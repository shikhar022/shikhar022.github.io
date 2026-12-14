---
title: Software-Connected Chai Making Machine
description: Connecting in-café chai machines to software so every cup is made to recipe, tracked and remotely managed.
---

# Software-Connected Chai Making Machine

> **Organisation:** Chaayos · **Role:** Led the software effort

<!-- TODO(owner): add period, team size, number of machines/cafés, hardware partner (if public), and what the machine actually did (brewing control, dispensing, telemetry). Correct anything below that differs from what you built. -->

## 1. Context

A chai chain's core product is made by hand at volume, so cups vary between cafés, between staff and between peak and off-peak hours. Recipes are customisable (milk, sugar, strength, add-ons), which makes consistency harder still.

A connected chai machine makes the recipe part of software. An order from the POS becomes a precise brewing program, and every cup the machine makes becomes data.

## 2. Requirements

### Functional
- Receive orders from the POS and translate each customised order into a machine brewing program.
- Manage a central recipe catalogue and push recipe updates to machines.
- Collect telemetry: cups made, recipe used, brew times, ingredient levels, faults.
- Support remote diagnostics and controlled firmware/config rollouts.

### Non-functional
| Concern | Target |
|---|---|
| Local autonomy | Machines keep working during internet outages |
| Latency | Order to brew start in seconds, inside the café |
| Safety | Only signed, validated recipes and firmware reach machines |
| Fleet management | Staged rollouts and rollback across cafés |

## 3. Architecture

```mermaid
flowchart LR
    subgraph Cafe["Café (local network)"]
        POS[POS] --> GW[Café edge gateway]
        GW <--> M1[Chai machine 1]
        GW <--> M2[Chai machine 2]
        GW --> BUF[(Local buffer)]
    end

    GW <-->|MQTT over TLS| BROKER[Device messaging broker]
    BROKER --> TEL[Telemetry ingestion]
    TEL --> TS[(Time-series / analytics store)]
    TS --> DASH[Ops & quality dashboards]
    TEL --> INV[Inventory system:<br/>actual consumption]

    REC[(Recipe catalogue)] --> FLEET[Fleet & config service]
    FLEET -->|signed recipes, config, firmware| BROKER
    TS --> ALERTS[Fault & maintenance alerts]
```

## 4. Components

| Component | Responsibility |
|---|---|
| **Café edge gateway** | Bridges the POS and the machines on the local network, so ordering never depends on the internet. Buffers telemetry while offline. |
| **Machine protocol adapter** | Translates a customised order (size, sugar, strength, add-ons) into the machine's brewing program, and machine states into events. |
| **Device messaging broker** | Lightweight publish/subscribe for telemetry upstream and commands/config downstream, with per-device identity. |
| **Recipe catalogue** | A single, versioned source of recipes, linked to the menu. |
| **Fleet & config service** | Device registry and staged rollout of recipes, config and firmware, with rollback. |
| **Telemetry ingestion & analytics** | Cups per machine, recipe adherence, brew times, faults, cleaning cycles. |
| **Inventory integration** | Actual dispensed quantities feed the real-time inventory system, closing the loop between theoretical and actual consumption. |

## 5. Key flows

```mermaid
sequenceDiagram
    participant POS
    participant GW as Edge gateway
    participant M as Chai machine
    participant C as Cloud

    POS->>GW: order: ginger chai, less sugar, large
    GW->>GW: map to brewing program (recipe v12)
    GW->>M: start program
    M-->>GW: progress / done / fault
    GW-->>POS: ready
    GW-)C: telemetry (buffered if offline)
    C-)GW: new recipe version (staged rollout)
```

## 6. Design decisions and trade-offs

| Decision | Alternatives considered | Why |
|---|---|---|
| **Local edge gateway** in each café | Machines talk to the cloud directly | Café internet is unreliable; making a cup must never depend on it. |
| **MQTT-style messaging** | HTTP polling | Low overhead, works over poor links, and handles both telemetry and commands. |
| **Recipes as versioned, signed config** | Recipes stored only on the machine | One central change updates the whole fleet consistently and can be rolled back. |
| **Staged rollouts** | Push to all machines at once | A bad recipe or firmware build affects a few cafés, not all of them. |
| **Telemetry feeds inventory** | Separate systems | Dispensed quantities are the most accurate consumption data available. |

## 7. Failure modes and resilience

| Failure | Detection | Mitigation |
|---|---|---|
| Internet outage | Gateway heartbeat | Local operation continues; telemetry buffered and replayed. |
| Machine fault mid-brew | Fault events | POS notified; staff fall back to manual preparation; maintenance ticket raised. |
| Bad recipe or firmware | Canary café metrics | Staged rollout with rollback. |
| Device compromise | Identity and signature checks | Per-device credentials; only signed payloads accepted. |

## 8. Observability and operations

- Fleet health: online machines, fault rates, firmware and recipe versions.
- Quality: recipe adherence and brew-time distributions per café.
- Maintenance: cleaning-cycle compliance and predicted service needs.

## 9. Outcomes

<!-- TODO(owner): add outcomes (consistency, prep time, throughput at peak, training time for new staff). -->

## 10. What I would do differently

<!-- TODO(owner): one or two honest reflections. -->
