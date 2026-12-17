---
title: Software-Connected Chai Making Machines
description: Connecting every Chaayos café's chai machines to the POS, kitchen and inventory systems, so each customised cup is brewed to recipe and every drop of milk is accounted for.
---

# Software-Connected Chai Making Machines

> **Organisation:** Chaayos · **Role:** Led a 20+ person cross-functional team (software, hardware, IT ops, product) · **Scale:** every Chaayos café, 3–4 machines per café, 500–1,000 cups per café per day

<!-- TODO(owner): correct any mechanism in sections 6–8 that differs from what you built. -->

## 1. Context

Chai is Chaayos's core product, and customers can customise it in many ways. Made by hand at high volume, two problems kept growing with the number of cafés:

- **Consistency at scale.** The same order tasted different from café to café, shift to shift, and between peak and quiet hours.
- **Variance in consumables.** Milk and condiments were used with no reliable link to what was sold, so wastage and over-use were invisible until stock counts, if at all.

The answer had to keep supporting **every customisation Chaayos offers**, so a fixed-menu vending machine was not an option.

The solution was chai machines that brew each cup **end to end**, driven by the same in-house point-of-sale and kitchen ordering system the café already used, with recipes controlled centrally, and with every brew feeding the real-time inventory system.

## 2. Requirements

### Functional
- Send every chai order, with its customisations, from the POS and kitchen ordering system to a machine automatically.
- Run several machines per café and spread orders across them.
- Control recipes centrally and roll them out to every café's machines over the air.
- Report what was brewed, so actual consumption of milk and condiments flows into inventory in real time.
- Use that data to drive café-to-warehouse replenishment and prevent stock-outs.

### Non-functional
| Concern | Target |
|---|---|
| Reliability | No lost or duplicated orders between POS and machine, even with flaky café networks and machine faults |
| Throughput | 500–1,000 cups per café per day across 3–4 machines, with peak-hour bursts |
| Consistency | Same recipe, same cup, in every café |
| Change control | Recipe changes applied centrally and rolled out safely to every café |
| Visibility | Consumption visible to café and warehouse operations in real time |

## 3. Architecture

```mermaid
flowchart TB
    subgraph Cloud["Cloud"]
        direction LR
        ADMIN[Recipe admin portal] --> RS[(Recipe catalogue)] --> OTA[OTA recipe distribution]
        INV[Real-time inventory] --> FC[Replenishment forecasting] --> WH[Warehouse: café indents]
        INV --> OPSD[Café & warehouse dashboards]
    end

    subgraph Cafe["Each café"]
        POS[In-house POS] --> KOS[Kitchen ordering system]
        KOS --> GW[In-house MQTT gateway]
        GW <--> TAB[Android tablet: machine orchestrator]
        TAB <-->|custom IoT protocol| M1[Chai machine 1]
        TAB <--> M2[Chai machine 2]
        TAB <--> M3[Chai machines 3-4]
    end

    OTA -->|recipe updates| KOS
    OTA -->|recipe updates| TAB
    GW -->|brews & consumption| INV
    POS -->|sales| INV
```

## 4. Components

| Component | Responsibility |
|---|---|
| **In-house POS & kitchen ordering system** | Takes the order with all its customisations and routes chai orders to the machines instead of the manual counter. |
| **In-house MQTT gateway** | Custom messaging layer that carries orders down to the café's machine setup and status, completion and consumption events back up. |
| **Android tablet orchestrator** | One per café. Receives orders, translates each customised order into a brewing program, assigns it to one of the café's 3–4 machines, and tracks it to completion. |
| **Chai machines** | Brew each cup end to end from the program they receive, and report progress, completion and faults. |
| **Recipe admin portal & catalogue** | Cloud-hosted, central control of recipes and customisation rules. |
| **OTA recipe distribution** | Pushes recipe updates over the air to each café's POS, kitchen ordering system and tablet, so every machine brews the same recipe. |
| **Real-time inventory system** | Built in-house. Turns each brew into precise milk and condiment consumption, giving live stock levels across café and warehouse operations. See [Real-time inventory](realtime-inventory.md). |
| **Replenishment forecasting** | Predicts each café's orders to the central warehouse from current stock, consumption over a 14-day window, and quarterly seasonality, for a café manager to review. |

## 5. Key flows

### An order becomes a cup

```mermaid
sequenceDiagram
    participant POS as POS
    participant KOS as Kitchen ordering
    participant GW as MQTT gateway
    participant TAB as Android orchestrator
    participant M as Chai machine
    participant INV as Inventory

    POS->>KOS: order: ginger chai, less sugar, large
    KOS->>GW: publish chai order
    GW->>TAB: deliver order
    TAB->>TAB: build brewing program from current recipe
    TAB->>M: assign to a free machine
    M-->>TAB: brewing… done (or fault)
    TAB-->>GW: order complete + quantities used
    GW-->>KOS: ready for pickup
    GW-)INV: consumption event
```

### Recipe change
1. Product or operations teams change a recipe in the admin portal.
2. The change is distributed over the air to every café's POS, kitchen ordering system and orchestrator tablet.
3. From then on, each new order is brewed with the new recipe, and inventory consumption follows the same recipe.

### Café-to-warehouse replenishment
1. Each brew reduces café stock in the real-time inventory system.
2. Forecasting combines current stock, consumption over the last 14 days and quarterly seasonality to suggest what each café needs; the café manager reviews the suggestion.
3. Indents are raised to the central warehouse ahead of stock-outs, with headroom for sudden order surges.

## 6. Design decisions and trade-offs

| Decision | Alternatives considered | Why |
|---|---|---|
| **One Android tablet orchestrating several machines per café** | Each machine connected to the POS directly | One place per café to queue orders, balance load across machines, and handle a machine going down. Machines stay simple. |
| **In-house MQTT gateway** | Request/response HTTP from POS to machines | Lightweight publish/subscribe suits many small, frequent order and status messages over café networks, in both directions. |
| **Machines driven by the existing POS and kitchen system** | A separate ordering screen on the machine | Staff keep one workflow, and every customisation the POS supports reaches the machine without re-entry. |
| **Recipes controlled centrally, pushed over the air** | Recipes configured on each machine | One change reaches every café consistently, which is the whole point of the consistency goal. |
| **Brews feed inventory directly** | Estimate usage from sales | Actual dispensed quantities are the most accurate consumption data, which is what brought variance under control. |
| **Forecast from recent trend plus seasonality** | Fixed par-level reordering | Café demand moves with day of week, weather and season; a trend-based forecast cuts stock-outs without overstocking. |

## 7. Failure modes and resilience

The hardest problem was making ordering resilient and fault-tolerant across a mix of web technologies and custom IoT protocols.

| Failure | Detection | Mitigation |
|---|---|---|
| Message lost between POS and machines | Missing acknowledgement | Acknowledged delivery with retries; order ids make retries safe. |
| Duplicate delivery after a retry | Order id already seen | Idempotent handling: the same order is never brewed twice. |
| A machine faults mid-shift | Fault or missing heartbeat | Orchestrator stops assigning to it and spreads orders across the remaining machines; staff alerted. |
| Café network unstable | Connection health | Orders queue and are delivered once the link recovers. |
| Bad recipe rolled out | Reports from cafés, consumption anomalies | Central fix in the admin portal, pushed again over the air. |
| Sudden order surge | Forecast vs actual | Forecast keeps buffer stock for surges; real-time levels flag cafés running low. |

<!-- TODO(owner): replace these mitigations with the exact mechanisms you used (QoS levels, ack/retry scheme, failover behaviour, offline handling). -->

## 8. Observability and operations

- Live order flow per café: queued, brewing, completed, failed.
- Machine health: online status, faults, utilisation per machine.
- Consumption against recipe per café, which surfaces variance in milk and condiments.
- Stock levels and forecast accuracy across cafés and the warehouse.

## 9. Outcomes

- **Milk wastage below 2%** across cafés.
- **Café NPS up about 30 points** on average.
- **Brand NPS rose from 28 to 42** within six months of the full rollout.
- Rolled out to **every Chaayos café**.

## 10. What I would do differently

- **Custom, rooted Android tablets from day one.** I would start with our own rooted Android build, with little to no bloatware, instead of off-the-shelf tablets. The orchestrator is critical to every order in the café, so it should run nothing it does not need.
- **One recipe construct for everything.** We built the chai recipe (what the machine brews) and the warehouse recipe (what inventory and replenishment consume) as two separate constructs. They should have been one from the beginning. A single recipe model, shared by the machines, inventory and the warehouse, would make recipe management far more thorough and able to handle even the smallest variations consistently across brewing, stock and ordering.
