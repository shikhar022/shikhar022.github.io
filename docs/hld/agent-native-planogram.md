---
title: Agent-Native Ecosystem for Planogram Building
description: An AI-agent-first platform where specialised agents and human merchandisers build store planograms together.
---

# Agent-Native Ecosystem for Planogram Building

> **Organisation:** Target · **Role:** Leading the build · **Status:** In progress

!!! note "Confidentiality"
    This is a proprietary system. This page describes the general architecture pattern only; it contains no internal details, data, or metrics.

<!-- TODO(owner): review this page with your employer's public-disclosure policy before publishing. Remove or generalise anything that should not be public. -->

## 1. Context

A **planogram** specifies exactly where each product sits on each shelf of each fixture in a store. Building planograms means balancing many constraints at once: fixture dimensions, product sizes, sales velocity, margins, vendor agreements, adjacency rules, store size and local demand. Done by hand across thousands of stores and frequent assortment changes, it is slow and hard to keep consistent.

An **agent-native** approach treats AI agents as first-class participants in this workflow rather than as an assistant added to an existing tool. Specialised agents take on well-defined parts of the work, use the same tools and data as people do, and hand results to human merchandisers for review and approval.

## 2. Requirements

### Functional
- Generate and revise planograms from assortment, fixture and performance data.
- Explain why each placement decision was made.
- Let merchandisers review, edit and approve, with agents adapting to their edits.
- Enforce hard rules (physical fit, compliance, vendor commitments) deterministically.

### Non-functional
| Concern | Target |
|---|---|
| Correctness | Hard constraints are never violated, whatever an agent proposes |
| Traceability | Every change attributable to an agent or a person, with reasoning |
| Human control | Nothing reaches stores without human approval |
| Evaluation | Agent quality measured continuously against agreed metrics |
| Cost and latency | Bounded per planogram |

## 3. Architecture

```mermaid
flowchart TB
    UI[Merchandiser workspace] <--> ORCH[Agent orchestrator]

    subgraph Agents["Specialised agents"]
        A1[Assortment agent]
        A2[Space allocation agent]
        A3[Compliance / rules agent]
        A4[Explanation agent]
    end
    ORCH <--> A1
    ORCH <--> A2
    ORCH <--> A3
    ORCH <--> A4

    subgraph Tools["Tool layer (shared by agents and people)"]
        T1[Product & fixture catalogue]
        T2[Sales & performance data]
        T3[Deterministic constraint solver / validator]
        T4[Planogram store & versioning]
    end
    A1 --> T1
    A1 --> T2
    A2 --> T3
    A3 --> T3
    A2 --> T4
    ORCH --> T4

    ORCH -. traces, decisions .-> EVAL[Evaluation & observability]
    UI -. human edits as feedback .-> EVAL
    T4 -->|approved planograms| DOWN[Store execution systems]
```

## 4. Components

| Component | Responsibility |
|---|---|
| **Merchandiser workspace** | Where people and agents work on the same planogram: review proposals, edit, approve. |
| **Agent orchestrator** | Breaks a planogram task into steps, routes them to specialised agents, manages shared state and decides when to ask a person. |
| **Specialised agents** | Each owns one narrow responsibility, which keeps prompts, tools and evaluation focused. |
| **Tool layer** | Typed, permissioned tools that agents call. Each tool is the same capability a person would use, which makes it auditable. |
| **Deterministic validator / solver** | Hard constraints are checked by code, not by a model, so a model mistake cannot produce a physically impossible or non-compliant planogram. |
| **Planogram store** | Versioned planograms with a full change history: who or what changed what, and why. |
| **Evaluation & observability** | Traces every agent step; measures quality against golden sets and human acceptance rates. |

## 5. Key flow

```mermaid
sequenceDiagram
    participant M as Merchandiser
    participant O as Orchestrator
    participant AG as Agents
    participant V as Validator
    participant S as Planogram store

    M->>O: Build planogram for fixture X, assortment Y
    O->>AG: plan & propose placements
    AG->>V: validate proposal
    V-->>AG: violations (if any)
    AG->>AG: revise until valid
    AG-->>O: proposal + reasoning
    O->>S: save draft version
    O-->>M: review with explanations
    M->>S: edit / approve
    S-->>O: edits recorded as feedback
```

## 6. Design decisions and trade-offs

| Decision | Alternatives considered | Why |
|---|---|---|
| **Several specialised agents** | One general agent | Narrow agents are easier to evaluate, debug and improve independently. |
| **Deterministic validation of hard rules** | Rely on the model to follow rules | Models are probabilistic; physical fit and compliance must be guaranteed. |
| **Agents use the same tools as people** | Separate agent-only APIs | One permission and audit model; agent actions are reviewable like human ones. |
| **Human approval before anything reaches stores** | Full automation | Keeps accountability with merchandisers and builds trust while quality is proven. |
| **Evaluation as part of the platform** | Ad-hoc testing | Model or prompt changes can quietly reduce quality; continuous evaluation catches it. |

## 7. Failure modes and resilience

| Failure | Detection | Mitigation |
|---|---|---|
| Agent proposes an invalid layout | Validator | Rejected and revised automatically; never saved as valid. |
| Low-quality but valid proposal | Human edit rate, evaluation scores | Feedback loop into prompts, tools and evaluation sets. |
| Model or provider outage | Error rates | Workspace stays usable manually; tasks resume later. |
| Runaway cost or loops | Step and token budgets per task | Hard budgets; orchestrator escalates to a person. |

## 8. Outcomes

<!-- TODO(owner): add only what is cleared for public sharing. -->
