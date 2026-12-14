---
title: <System name>
description: <One line: what it does and why it mattered>
---

# <System name>

> **Organisation:** <Company> · **Role:** <Your role> · **Period:** <YYYY–YYYY> · **Team:** <size / shape>

## 1. Context

What the business was trying to do, and why the existing approach was not good enough.

## 2. Requirements

### Functional
- …

### Non-functional
| Concern | Target |
|---|---|
| Throughput | … |
| Latency | p99 … |
| Availability | … |
| Consistency | … |

## 3. Architecture

```mermaid
flowchart LR
    A[Client] --> B[Service]
    B --> C[(Store)]
```

## 4. Components

| Component | Responsibility | Technology |
|---|---|---|
| … | … | … |

## 5. Key flows

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Service
    C->>S: request
    S-->>C: response
```

## 6. Design decisions and trade-offs

| Decision | Alternatives considered | Why |
|---|---|---|
| … | … | … |

## 7. Failure modes and resilience

| Failure | Detection | Mitigation |
|---|---|---|
| … | … | … |

## 8. Observability and operations

## 9. Outcomes

- …

## 10. What I would do differently
