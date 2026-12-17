---
title: Real-Time Inventory for a QSR Chain
description: A from-scratch inventory system connecting every Chaayos café with regional warehouses and kitchens, mapping each sale to a recipe so consumption is exact, and turning that into predictive café ordering.
---

# Real-Time Inventory for a Quick-Service Restaurant Chain

> **Organisation:** Chaayos · **Role:** Led the effort; personally built variance reconciliation and predictive café ordering · **Team:** 12 engineers · **Scale:** ~10k orders/day at peak, two regional hubs (Delhi, Mumbai)


## 1. Context

Chaayos ran its inventory on a third-party system. It had two limits that mattered more as the chain grew:

- **Little room for customisation.** Chaayos's menu, its customisations, and the mix of finished and semi-finished items did not fit the stock product's model.
- **No deep integration with the in-house café ordering system.** Sales and stock lived apart, so what was sold could not be tied to what was consumed.

The goal was an in-house system that connects café ordering, cafés, regional kitchens and warehouses, so day-to-day operations could be controlled from one place.

It became the first system in the Indian QSR industry to connect a regional warehouse-and-café network this deeply:

- **Hub and spoke:** one warehouse and one kitchen per region serving the cafés around them, with a single view of variance on critical consumables from hub to café.
- **Every sale mapped to a recipe**, and so to exact material consumption, which made consumption trends reviewable and analysable.
- **That consumption feeding predictive ordering**, so cafés replenish ahead of each cycle.

## 2. Requirements

### Functional
- Update café stock in real time from every order, through the recipe of each item sold.
- Model finished and semi-finished items, their recipes, and their packaging types (such as UNIT and LOOSE), with conversions between units.
- Track movements across the network: café orders to the regional warehouse and kitchen, dispatch, and receipt at the café.
- Reconcile expected stock against daily closing counts and report variance.
- Suggest each café's next order from its consumption, for a café manager to review.
- Migrate from the third-party system without losing the current stock position.

### Non-functional
| Concern | Target |
|---|---|
| Freshness | Stock reflects each order in real time |
| Throughput | ~10k orders/day at peak across two regions |
| Correctness | Every order applied exactly once; every movement traceable |
| Precision | Quantities tracked to 6 decimal places across unit conversions |
| Flexibility | New items, recipes and packaging types without code changes |
| Trust | Order suggestions good enough that managers adopt them |

## 3. Architecture

```mermaid
flowchart TB
    subgraph Cafes["Cafés (per region)"]
        POS[In-house POS & kitchen ordering] -->|order events| Q[[AWS SQS]]
        CM[Chai machines] -->|brew events| Q
        STAFF[Café staff:<br/>receipts, wastage, counts]
    end

    subgraph Platform["Inventory platform (Spring on EC2)"]
        API[Inventory API]
        Q --> CONS[Consumption service:<br/>sale → recipe → materials]
        CAT[(Recipe & packaging catalogue)] --> CONS
        CONS --> ES[(Event store: MongoDB)]
        API --> ES
        ES --> PROJ[Stock projections:<br/>café, warehouse, kitchen]
        PROJ --> VAR[Variance reconciliation]
        PROJ --> FC[Predictive ordering:<br/>14-day window + quarterly seasonality]
    end

    subgraph Hub["Regional hub (Delhi, Mumbai)"]
        WH[Warehouse]
        KIT[Kitchen: semi-finished goods]
    end

    STAFF --> API
    FC -->|suggested order| MGR[Café manager review]
    MGR -->|approved indent| POOL[Order pooling & logistics planning]
    POOL --> WH
    POOL --> KIT
    WH -->|dispatch| STAFF
    KIT -->|dispatch| STAFF
    PROJ --> UI[Angular dashboards:<br/>café ops & warehouse ops]
    VAR --> UI
```

## 4. Components

| Component | Responsibility |
|---|---|
| **Recipe & packaging catalogue** | Defines how each menu item consumes materials. Chai, with many customised variants, is measured on its core ingredients: milk, chai patti and sugar. Food items use semi-finished goods from the regional kitchen and warehouse, each in a packaging type such as UNIT or LOOSE, with unit conversions so consumption is exact. |
| **Order and brew events via SQS** | Every café order, and every chai machine brew, is published to a queue, decoupling café operations from inventory processing. |
| **Consumption service** | Turns each order into material movements through the catalogue and appends them to the event store. |
| **Event store (MongoDB)** | Event-sourced record of every inventory movement: consumption, receipts, dispatches, transfers, wastage and count adjustments. The current stock is derived from it. |
| **Stock projections** | Current stock per café, warehouse and kitchen, derived from the events and served to dashboards and forecasting. |
| **Variance reconciliation** | Compares expected stock with physical counts per item and location, and surfaces the gaps for review. |
| **Predictive ordering** | Suggests each café's next order from consumption over a 14-day calibration window adjusted for quarterly seasonality, using basic statistical models. A café manager reviews and adjusts it before it is sent. |
| **Order pooling & logistics planning** | Pools approved café orders per region for the warehouse and kitchen; the system and the ops team plan the deliveries. |
| **Angular dashboards** | Live stock, movements, variance and orders for café and warehouse operations. |

## 5. Key flows

### A sale depletes stock

```mermaid
sequenceDiagram
    participant POS as Café POS
    participant Q as SQS
    participant C as Consumption service
    participant CAT as Recipe catalogue
    participant ES as Event store
    participant P as Projections

    POS->>Q: order event (items + customisations)
    Q->>C: deliver
    C->>CAT: recipe + packaging for each item
    C->>ES: append consumption events
    ES->>P: update café stock
    C->>Q: acknowledge
```

### Café replenishment cycle

```mermaid
sequenceDiagram
    participant F as Predictive ordering
    participant M as Café manager
    participant H as Regional hub
    participant C as Café

    F->>M: suggested order (14-day trend × quarterly seasonality)
    M->>M: review and adjust
    M->>H: approved indent
    H->>H: pool orders, plan logistics
    H->>C: dispatch from warehouse & kitchen
    C->>C: receive → stock updated
```

How a suggestion is formed:

```text
expected demand  = average daily consumption over the last 14 days × seasonal factor for the quarter
suggested order  = expected demand for the next cycle − current stock − stock already in transit + buffer
```

### Variance reconciliation
Café staff count stock **every day at closing**. Each count is compared with the expected stock from the event store, and the difference is recorded as a variance event rather than overwriting the stock. Two levels of review:

- **Café manager:** reviews the café's variance every day after the closing count.
- **Operations:** reviews variance on critical items, tracked from the hub through to the café.

### Migration
The switch from the third-party system was a one-time setup: the current inventory across cafés, warehouses and kitchens was loaded as opening stock, and the new system took over from that point.

## 6. Design decisions and trade-offs

### The hardest problems

1. **Unit conversions across packaging types.** The same material moves as crates, packs, UNIT or LOOSE items, and is consumed in ml, grams or pieces. Every conversion had to be exact, or variance would be noise rather than signal.
2. **Never losing or double-counting an order in the queue.** At around 10k orders a day, each order had to change stock exactly once, whatever retries or redeliveries happened between the cafés and the inventory service.
3. **Precision to 6 decimal places.** Small per-order quantities, multiplied across thousands of orders and converted between units, drift quickly if rounded. Every transaction was tracked to 6 decimal places.
4. **A forecast managers would trust.** Suggestions only help if café managers accept them. The model had to be accurate and simple enough to explain.

<!-- TODO(owner): if you want, add one line per problem on how you solved it (e.g. decimal type used, idempotency key, how forecast accuracy was proven to managers). -->

### Decisions

| Decision | Alternatives considered | Why |
|---|---|---|
| **Build in-house** | Keep customising the third-party system | The stock product could not model Chaayos's menu or integrate deeply with the in-house ordering system. |
| **Event sourcing for inventory movements** | Update a stock number in place | Every number can be traced to the sale, receipt or count behind it, which is what variance review depends on. |
| **Queue (SQS) between cafés and inventory** | Synchronous calls from the POS | Café ordering never waits on inventory, and order spikes are absorbed by the queue. |
| **Chai measured on core ingredients** | A full recipe per chai variant | Every customisation changes the recipe; measuring milk, chai patti and sugar keeps it accurate where it matters without exploding the catalogue. |
| **Semi-finished goods with packaging types** | Track only raw ingredients | Food is assembled in cafés from kitchen-made items; modelling them in their real packaging is what makes consumption exact. |
| **Hub and spoke per region** | Each café ordering independently | Pooling orders per region lets one warehouse and kitchen plan logistics efficiently and gives one view of variance from hub to café. |
| **Human-in-the-loop ordering** | Fully automatic orders | Managers know local events the data does not; reviewing suggestions also built trust in the model. |
| **Basic statistics for forecasting** | Complex ML models | Explainable to café managers, cheap to run, and good enough with a 14-day window and quarterly seasonality. |
| **One-time migration of current stock** | Running both systems in parallel | A clean cut-over avoided reconciling two systems against each other. |

## 7. Failure modes and resilience

| Failure | Detection | Mitigation |
|---|---|---|
| Order event delivered twice | Order id already processed | Consumption is applied once per order. |
| Inventory processing slow or down | Queue depth | Café ordering continues; the queue holds events until processing catches up. |
| Wrong recipe or conversion | Systematic variance on an item | Fix the catalogue; stock is re-derived from the events. |
| Missed receipt or wastage entry | Negative or drifting stock | Flagged in dashboards; corrected through a new event, never by editing history. |
| Unusual demand spike | Actual vs suggested order | Manager adjusts the suggestion before approving it. |

<!-- TODO(owner): correct these to the mechanisms you actually used. -->

## 8. Observability and operations

- Queue depth and processing lag from café order to stock update.
- Live stock per café, warehouse and kitchen.
- Variance by item, café and region, with the critical items tracked end to end.
- How often managers change suggested orders and by how much, as a measure of forecast quality.

## 9. Outcomes

- **Fine-grained, real-time control of wastage and variance** across cafés and warehouses, which directly improved the organisation's **EBITDA**.
- The first deeply connected warehouse-and-café inventory network in the Indian QSR industry.
- Every sale mapped to recipe-level consumption, available for trend review and analysis.
- Together with the [connected chai machines](connected-chai-machine.md), milk wastage brought below 2% across cafés.

## 10. What I would do differently

- **Choose the stack with more awareness of its limits.** I would understand the trade-offs of each piece of the stack more deeply up front, rather than discovering them under production load.
- **Build idempotency controls in from day one.** Making every order and movement safe to process more than once should be part of the foundation, not hardened later.
- **Invest in a much better testing framework.** A test harness that pushes the system to its limits would have shown us where it would break before production did.
