---
title: Adaptive Rate Limiting and Request Pruning
description: Protecting core systems under stress by learning safe capacity from latency and shedding long-tail partner traffic first, based on past behaviour.
---

# Adaptive Rate Limiting and Request Pruning for Long-Tail Partners

> **Organisation:** Agoda · **Role:** Led the effort

<!-- TODO(owner): add period, team size, and public numbers (traffic share of long-tail partners, incidents prevented, availability improvement). Correct anything below that differs from what you built. -->

## 1. Context

A travel marketplace serves search and pricing traffic from many partners: affiliates, meta-search sites and API integrators. The traffic is very uneven:

- A small number of partners bring most of the bookings.
- A **long tail** of partners sends large volumes of search traffic that rarely converts.

Static, per-partner rate limits are a poor fit here. Set them high and the long tail can overload shared systems during a peak or an incident. Set them low and good partners are throttled even when there is plenty of spare capacity. Real capacity also changes all the time: deployments, cache warm-up, a slow dependency, a regional failover.

The goal was for the system to **discover its own safe capacity**, and when it has to drop work, to **drop the least valuable work first**.

## 2. Requirements

### Functional
- Limit concurrency to downstream systems based on observed health, not fixed numbers.
- Under stress, prune requests by partner priority, derived from each partner's past behaviour (for example conversion and booking value).
- Protect top partners: they are only limited when the system truly cannot serve them.
- Keep manual overrides for contractual commitments and incident response.

### Non-functional
| Concern | Target |
|---|---|
| Overhead | Admission decision in microseconds, with no remote call on the hot path |
| Reaction time | Seconds to react to a downstream slowdown |
| Stability | No oscillation between over-admitting and over-shedding |
| Fairness | Pruning in priority order, with deterministic, explainable decisions |

## 3. Architecture

```mermaid
flowchart LR
    P[Partner traffic] --> GW[Edge / API gateway]
    GW --> AD

    subgraph Node["Each service instance"]
        AD[Admission controller] --> PR{Priority pruner}
        PR -->|below cutoff| REJ[Fast reject / degraded response]
        PR -->|above cutoff| LIM{Adaptive concurrency limiter}
        LIM -->|no slot| REJ
        LIM -->|slot| H[Request handler]
        H --> DS[(Downstream systems)]
        H -->|latency, outcome| LIM
    end

    BEH[(Partner behaviour data:<br/>searches, bookings, value)] --> SC[Partner scoring job]
    SC -->|priority tiers / percentiles| CFG[Config distribution]
    OPS[Ops overrides] --> CFG
    CFG --> PR

    Node -. utilisation, sheds by tier .-> OBS[Metrics & alerts]
```

## 4. Components

| Component | Responsibility |
|---|---|
| **Adaptive concurrency limiter** | Runs inside each instance. Tracks a baseline latency (the minimum observed in a window) and a smoothed recent latency. When recent latency rises well above the baseline, the downstream is queueing, so the limit shrinks; when latency stays near the baseline under load, the limit grows. Timeouts and overload errors cause a sharp multiplicative back-off. |
| **Priority pruner** | Turns limiter utilisation into a *pressure* value between 0 and 1. As pressure rises, a cutoff rises with it, and requests from partners ranked below the cutoff are rejected early, before they use any downstream capacity. |
| **Partner scoring job** | Periodically ranks partners from historical behaviour (for example bookings per search, revenue, contract tier) using decayed averages, so the ranking follows recent behaviour without reacting to noise. Unknown partners rank lowest. |
| **Config distribution** | Pushes rankings and overrides to every instance; instances keep the last good copy if distribution fails. |
| **Ops overrides** | Pin a partner's tier (contractual commitments) or force a minimum shed level during an incident. |

## 5. How the decisions are made

**Concurrency limit** (per instance, updated on each completed request):

```text
gradient  = clamp(tolerance × baselineLatency / recentLatency, 0.5, 1.0)
newLimit  = limit × gradient + headroom
limit     = smoothed(limit → newLimit)        # avoid oscillation
on timeout or overload error: limit = limit × backoffRatio
```

The limit only grows when the instance is actually busy, because low latency at low load says nothing about behaviour at higher load.

**Pruning cutoff:**

```text
pressure = clamp((utilisation − shedStart) / (shedFull − shedStart), 0, 1)
cutoff   = pressure × protectedPercentile
reject if partnerPercentile < cutoff
```

```mermaid
flowchart LR
    U0["Utilisation below shedStart"] --> N0[No pruning]
    U1["Rising pressure"] --> N1[Long-tail partners pruned first]
    U2["Full pressure"] --> N2[Everything below the protected tier pruned]
    U3["Still over capacity"] --> N3[Limiter rejects remaining excess, top partners included]
```

## 6. Design decisions and trade-offs

| Decision | Alternatives considered | Why |
|---|---|---|
| **Latency-based concurrency limit** | Fixed requests-per-second limits | Real capacity changes with deployments, data mix and dependency health. Latency is the earliest sign of queueing and needs no manual tuning per service. |
| **Limit concurrency, not request rate** | Token buckets | By Little's law, concurrency reflects the actual load on the downstream; the same request rate can be safe or fatal depending on latency. |
| **Local, per-instance decisions** | A central rate-limit service | No network call on the hot path, and no single point of failure. Each instance converges independently; the scoring data that needs global knowledge changes slowly and is pushed asynchronously. |
| **Prune by historical value** | Equal shedding across all partners | Shedding equally makes every partner's experience worse. Shedding the long tail first keeps the traffic that brings revenue healthy. |
| **Decayed scores with periodic re-ranking** | Real-time scoring | Rankings need to be stable within an incident, but must still follow changes over days. |
| **Unknown partners rank lowest** | Neutral default | New or unidentified traffic is the safest to drop first. |
| **Fast, cheap rejects** (or degraded responses) | Queueing excess requests | Queueing under overload only increases latency for everyone and leads to retry storms. |

## 7. Failure modes and resilience

| Failure | Detection | Mitigation |
|---|---|---|
| Limiter shrinks too far after a short latency spike | Limit and reject-rate metrics | Smoothing, minimum limit, and a periodic reset of the baseline window. |
| Baseline latency changes permanently (new hardware, new data) | Baseline drift | Baseline window resets so the limiter re-learns. |
| Scoring data stale or missing | Config age metric | Instances keep the last good ranking; manual overrides remain available. |
| Retry storms from rejected partners | Reject and retry rates per partner | Fast rejects with retry hints; edge rate limits for abusive clients. |
| A top partner wrongly ranked low | Shed-by-partner dashboards | Ops override pins the tier immediately. |

## 8. Observability and operations

- Per instance: current limit, in-flight requests, utilisation, pressure, cutoff.
- Per partner tier: admitted, pruned and rejected counts, so business teams can see who was affected during an event.
- Alerts on sustained pruning of protected tiers, which means the system is under-provisioned rather than just protecting itself.

## 9. Outcomes

- Core systems stay available under stress by shedding low-value traffic first, instead of failing for everyone.
- Capacity limits follow real downstream health without manual tuning.

<!-- TODO(owner): add measurable outcomes, e.g. incidents avoided, availability during peaks, booking impact protected. -->

## 10. What I would do differently

<!-- TODO(owner): one or two honest reflections. -->
