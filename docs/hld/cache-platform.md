---
title: Cache Platform at 4 Trillion Requests a Day
description: A shared, self-service caching platform that lets product teams run large caches safely without each team becoming cache experts.
---

# Cache Platform at 4 Trillion Requests a Day

> **Organisation:** Agoda · **Role:** Led the platform effort · **Scale:** ~4 trillion cache requests per day

<!-- TODO(owner): add period, team size, and any numbers you can share publicly (hit ratio, p99, cost saved, number of onboarded teams). Correct any component below that differs from what you built. -->

## 1. Context

In a large travel marketplace almost every page view fans out into availability, pricing and content lookups, and most of those are served from caches. When each product team runs its own cache clusters with its own client settings, a few problems keep recurring:

- **Inconsistent client behaviour.** Different timeouts, retries and serialisation formats per team mean one bad configuration can amplify load during an incident.
- **Stampedes.** A hot key expiring, or a cold node joining, sends a burst of identical requests to the source of truth.
- **Operational load.** Capacity planning, resharding and upgrades are repeated by every team, and done differently each time.
- **No shared visibility.** Hit ratio, key-size distribution and hot keys are not visible to anyone outside the owning team.

The goal was one platform that product teams adopt by configuration, with safe defaults built in, that operates at the company's full request volume.

## 2. Requirements

### Functional
- Self-service onboarding: a team declares a cache (namespace, TTL policy, size, consistency needs) and gets a provisioned, monitored cache.
- A standard client library for the JVM services, with read-through, write-through and explicit invalidation.
- Multi-tier lookups: an in-process tier plus a shared distributed tier.
- Invalidation driven by changes in the source data.

### Non-functional
| Concern | Target |
|---|---|
| Throughput | ~4 trillion requests/day across all tenants (tens of millions per second at peak) |
| Latency | Sub-millisecond for in-process hits; low single-digit milliseconds at p99 for the distributed tier |
| Availability | A cache failure must degrade to slower responses, never to errors |
| Isolation | One tenant's hot keys or bad config must not affect another tenant |
| Operability | Resharding, scaling and upgrades without downtime |

## 3. Architecture

```mermaid
flowchart TB
    subgraph Svc["Product service (JVM)"]
        APP[Application code] --> CL[Cache client library]
        CL --> L1[L1: in-process cache]
    end

    CL -->|miss| PX[Routing / sharding layer]
    PX --> L2A[(L2 cluster A)]
    PX --> L2B[(L2 cluster B)]
    CL -->|miss in all tiers| SRC[(Source of truth / upstream service)]

    CP[Control plane] -->|tenant config, TTLs, limits| CL
    CP -->|provision & scale| L2A
    CP -->|provision & scale| L2B

    CDC[Change events from source systems] --> INV[Invalidation service]
    INV -->|evict / refresh| PX
    INV -->|broadcast| CL

    CL -. metrics, hot-key samples .-> OBS[Observability pipeline]
    PX -. metrics .-> OBS
    OBS --> DASH[Per-tenant dashboards & alerts]
```

## 4. Components

| Component | Responsibility |
|---|---|
| **Client library** | The only way tenants talk to the platform. Encapsulates timeouts, retries, serialisation, tier lookup order, request coalescing and early refresh, so safe behaviour is the default rather than something each team gets right on their own. |
| **L1 in-process tier** | Bounded per-instance cache for the hottest keys. Absorbs the most traffic at the lowest cost. |
| **Routing / sharding layer** | Consistent hashing of keys onto L2 nodes, so adding or removing a node moves only a small fraction of keys. Hides topology from clients. |
| **L2 distributed tier** | Shared clusters per tenant group, sized and placed by the control plane. |
| **Control plane** | Tenant registry, quotas, TTL policies and rollout of client configuration; provisions and scales clusters. |
| **Invalidation service** | Consumes change events from source systems and evicts or refreshes affected keys across tiers. |
| **Observability** | Per-tenant hit ratio, latency, key/value size distributions and hot-key detection. |

## 5. Key flows

### Read path with request coalescing and stale-while-revalidate

```mermaid
sequenceDiagram
    participant R as Requests (many, same key)
    participant C as Client library
    participant L1 as L1
    participant L2 as L2
    participant S as Source

    R->>C: get(k)
    C->>L1: lookup
    alt fresh in L1
        L1-->>C: value
    else stale but within grace window
        L1-->>C: stale value (returned immediately)
        C-)S: single background refresh
    else miss
        C->>L2: lookup
        alt hit in L2
            L2-->>C: value (copied into L1)
        else miss everywhere
            Note over C: concurrent callers for k wait on one in-flight load
            C->>S: one load
            S-->>C: value
            C->>L2: write
            C->>L1: write
        end
    end
    C-->>R: value
```

### Invalidation
1. A source system publishes a change event (entity id plus version).
2. The invalidation service maps it to cache keys using the tenant's key schema.
3. Keys are evicted (or refreshed) in L2, and an invalidation message is fanned out to client instances to drop them from L1.
4. Versioned values protect against an older write landing after a newer one.

## 6. Design decisions and trade-offs

| Decision | Alternatives considered | Why |
|---|---|---|
| A **thick client library** as the platform's front door | A remote cache proxy in front of every cluster | At this request volume an extra network hop on every call costs too much. A library also lets the platform own the risky behaviour (retries, timeouts, coalescing) in one place. The cost is version skew across services, handled by keeping config server-driven and keeping the library API small. |
| **Two tiers (in-process + distributed)** | Distributed only | The hottest keys are hit far more often than the rest; serving them in-process removes most of the network traffic and protects L2 from hot-key overload. The cost is a short window where L1 copies can be stale, bounded by short L1 TTLs and broadcast invalidation. |
| **Request coalescing in the client** | Lock keys in L2 | Coalescing per instance needs no coordination and removes the largest share of duplicate loads. Distributed locks add latency to the common path. |
| **Probabilistic early refresh** for hot keys | Fixed TTL only | Fixed TTLs make many instances expire the same key at the same moment. Refreshing slightly early, with a probability that grows near expiry, spreads that load over time. |
| **Serve stale on source failure** | Fail the request | For pricing and availability data, a slightly old answer is far better than an error page. Grace windows are set per tenant, because some data cannot be stale. |
| **Consistent hashing with virtual nodes** | Modulo sharding | Scaling a cluster moves only a fraction of keys, avoiding a cluster-wide cold start. |
| **Tenant isolation by cluster groups and quotas** | One big shared cluster | Contains noisy neighbours and makes cost attribution simple. |

## 7. Failure modes and resilience

| Failure | Detection | Mitigation |
|---|---|---|
| L2 node down | Client error rate, health checks | Consistent hashing reroutes; short client timeouts and a circuit breaker fall back to L1/stale data or the source with coalescing. |
| Hot key overloading one node | Hot-key sampling in the client | Served from L1; key replication for known hot keys. |
| Mass expiry / cold start after deploy | Spike in loads per key | Coalescing, early refresh, staggered TTLs (jitter), warm-up for new nodes. |
| Source of truth slow or down | Load latency, error rate | Serve stale within grace window; back off refreshes. |
| Bad tenant config rolled out | Canary metrics | Config rolled out gradually through the control plane, with automatic rollback. |
| Oversized values | Value-size histograms | Size limits in the client; alerts to the owning team. |

## 8. Observability and operations

- Per-tenant dashboards: hit ratio per tier, p50/p99 latency, load rate on the source, coalesced-request count, stale-served count.
- Hot-key and big-value reports, sent to owning teams.
- Capacity forecasts from memory and throughput trends drive automated scaling through the control plane.

## 9. Outcomes

- Platform serving around **4 trillion requests a day** across product teams.
- Safe caching behaviour (coalescing, timeouts, stale-on-failure) became the default for every team that adopted the client.

<!-- TODO(owner): add measurable outcomes you can share: hit ratio, latency, source load reduction, infra cost, teams onboarded, incidents avoided. -->

## 10. What I would do differently

<!-- TODO(owner): one or two honest reflections, e.g. what you would build first, or a decision you would revisit. -->
