---
title: High-Level Designs
---

# High-Level Designs

Designs of systems I have led. Each one follows the same structure, so they are easy to compare:

1. Context
2. Requirements (functional and non-functional)
3. Architecture
4. Components
5. Key flows
6. Design decisions and trade-offs
7. Failure modes and resilience
8. Observability and operations
9. Outcomes
10. What I would do differently

## Scale & platform

- **[Cache platform at 4 trillion requests a day](cache-platform.md)** (Agoda): multi-tier caching, request coalescing, stale-while-revalidate, tenant isolation.
- **[Adaptive rate limiting & request pruning](adaptive-rate-limiting.md)** (Agoda): latency-driven concurrency limits, shedding long-tail partners first.

## AI systems

- **[Agent-native ecosystem for planogram building](agent-native-planogram.md)** (Target): specialised agents, deterministic guardrails, human approval.

## Retail & IoT

- **[Real-time inventory for a QSR chain](realtime-inventory.md)** (Chaayos): recipe-based depletion, event-sourced ledger, offline-first cafés.
- **[Software-connected chai making machine](connected-chai-machine.md)** (Chaayos): edge gateway, device fleet, recipe rollouts.
