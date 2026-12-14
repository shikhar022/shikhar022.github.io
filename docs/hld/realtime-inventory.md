---
title: Real-Time Inventory for a QSR Chain
description: A from-scratch, recipe-aware inventory system giving every café a live view of its stock, which was the first of its kind in the Indian QSR industry.
---

# Real-Time Inventory for a Quick-Service Restaurant Chain

> **Organisation:** Chaayos · **Role:** Led the build from scratch · **Distinction:** First real-time inventory system in the QSR industry

<!-- TODO(owner): add period, team size, number of cafés, and any numbers you can share (wastage reduced, stock-outs reduced, time saved on counts). Correct anything below that differs from what you built. -->

## 1. Context

In a chai café chain, stock is usually known only at day end: staff count stock, someone enters it into a spreadsheet or ERP, and the head office learns about a milk shortage or unusual wastage the next morning.

That leads to:
- **Stock-outs during peak hours** for core ingredients like milk and tea.
- **Over-ordering and wastage** of perishables, because nobody trusts the numbers.
- **Unexplained variance** between what should have been used and what was used, with no way to tell whether the cause is recipe drift, wastage, or theft.

The goal was to know **every café's stock of every ingredient at any moment**, derived automatically from what the café sells.

## 2. Requirements

### Functional
- Deplete ingredients automatically from point-of-sale orders using recipes (menu item → ingredient quantities, including variants such as sugar-free or size).
- Record deliveries, transfers, wastage and physical counts.
- Show live stock per café, with low-stock alerts against par levels.
- Report variance: expected usage against counted usage.
- Feed replenishment and ordering.

### Non-functional
| Concern | Target |
|---|---|
| Freshness | Stock reflects a sale within seconds |
| Correctness | Each order is applied exactly once, even with retries from unreliable café networks |
| Offline tolerance | Cafés keep selling when the network drops; events sync later |
| Auditability | Every stock change traceable to its cause |

## 3. Architecture

```mermaid
flowchart LR
    subgraph Cafe["Café"]
        POS[POS terminals] --> Q[Local outbox]
        TAB[Store tablet:<br/>receipts, wastage, counts] --> Q
    end

    Q -->|events with order id| ING[Ingestion API]
    ING --> BUS[[Event stream, partitioned by café]]

    MENU[(Menu & recipe service)] --> EXP
    BUS --> EXP[Recipe explosion:<br/>order → ingredient depletions]
    EXP --> LEDGER[(Inventory ledger:<br/>append-only)]
    BUS --> LEDGER

    LEDGER --> PROJ[Stock projection]
    PROJ --> LIVE[(Current stock per café × ingredient)]
    PROJ --> ALERT[Low-stock / anomaly detection]

    LIVE --> DASH[Ops dashboards & store app]
    ALERT --> NOTIF[Notifications to café & ops]
    LIVE --> REPL[Replenishment / indent suggestions]
    LEDGER --> VAR[Variance reports]
```

## 4. Components

| Component | Responsibility |
|---|---|
| **Local outbox in the café** | Every POS and tablet action is stored locally first and sent with a stable id. Selling never waits for the network. |
| **Ingestion API** | Authenticates cafés, validates events and deduplicates by event/order id. |
| **Event stream** | Partitioned by café, so all events for one café are processed in order while cafés scale independently. |
| **Recipe explosion** | Turns `2 × masala chai (regular)` into milk, tea leaves, sugar and masala depletions, using the recipe version that was active at the time of sale. |
| **Inventory ledger** | Append-only record of every change: receipts, consumption, wastage, transfers, count adjustments. The current level is the sum of the ledger. |
| **Stock projection** | Keeps a materialised current-level table for fast reads, and can be rebuilt from the ledger. |
| **Alerts** | Fire when an ingredient *crosses* below par (not on every sale while it stays low), and on unusual depletion patterns. |
| **Variance reporting** | Compares theoretical usage (from sales × recipes) with actual usage (from counts) per ingredient and café. |

## 5. Key flows

### A sale depletes stock

```mermaid
sequenceDiagram
    participant POS as POS (café)
    participant API as Ingestion
    participant EX as Recipe explosion
    participant L as Ledger
    participant P as Projection
    participant A as Alerts

    POS->>API: order #1042 (retries until acknowledged)
    API->>API: seen #1042 before? → ack, skip
    API->>EX: order event
    EX->>L: append depletions (all lines atomically)
    L->>P: update current levels
    P->>A: milk crossed below par?
    A-->>POS: low-stock alert to café tablet
```

### Physical count
A count is not a separate value that overwrites stock. It is recorded as an **adjustment event** equal to *counted − expected*. That variance is the number operations teams care about, and keeping it as an event preserves the full audit trail.

## 6. Design decisions and trade-offs

| Decision | Alternatives considered | Why |
|---|---|---|
| **Event-sourced ledger + projection** | Updating a stock column in place | Every number can be explained, variance can be computed after the fact, and projections can be rebuilt if a recipe was wrong. |
| **Derive consumption from sales via recipes** | Staff log usage manually | Manual logging is not done at peak hours. Sales data already exists and is accurate. |
| **Idempotency by order id** | At-least-once processing without dedupe | Café networks are unreliable and POS terminals retry, so duplicate submissions are normal. |
| **Partition by café** | Global ordering | Cafés are independent, so per-café ordering is enough and scales horizontally. |
| **Allow stock to go negative** | Block the sale | The sale already happened. A negative level is a useful signal of a missed receipt entry or a wrong recipe. |
| **Versioned recipes** | Only the current recipe | Recipe changes must not rewrite history; past sales deplete according to the recipe at that time. |
| **Alert on crossing a threshold** | Alert on every low reading | Prevents alert floods during busy periods. |

## 7. Failure modes and resilience

| Failure | Detection | Mitigation |
|---|---|---|
| Café offline | Heartbeat gaps | Local outbox; events replay in order when back online. |
| Duplicate order submission | Id seen before | Idempotent ingestion; acknowledged without reapplying. |
| Wrong recipe configured | Systematic variance on one ingredient | Fix the recipe version; rebuild affected projections from the ledger. |
| Missed delivery entry | Negative stock | Alert to the café to record the receipt. |
| Projection corrupted or behind | Lag metrics, reconciliation checks | Rebuild from the ledger. |

## 8. Observability and operations

- Ingestion lag per café, events per minute, duplicate rate.
- Projection lag behind the ledger.
- Variance dashboards per ingredient, café and region for operations and finance.

## 9. Outcomes

- Live stock visibility across cafés, built from scratch, and the first system of its kind in the QSR industry.

<!-- TODO(owner): add measurable outcomes (wastage reduced, stock-outs reduced, count effort saved, ordering accuracy). -->

## 10. What I would do differently

<!-- TODO(owner): one or two honest reflections. -->
