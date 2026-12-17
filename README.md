# Shikhar Srivastava · System Designs

High-level designs of the backend and platform systems I have led over 14 years, at **Target, Agoda, Chaayos, HERE and Sapient**.

**Live site:** https://shikhar022.github.io/ · **LinkedIn:** [shikhar-srivastava-024](https://www.linkedin.com/in/shikhar-srivastava-024)

## Designs

| Design | Organisation | Highlights |
|---|---|---|
| [Cache platform at 4 trillion requests a day](docs/hld/cache-platform.md) | Agoda | Multi-tier caching, request coalescing, stale-while-revalidate, tenant isolation |
| [Adaptive rate limiting & request pruning](docs/hld/adaptive-rate-limiting.md) | Agoda | Latency-driven concurrency limits, shedding long-tail partners first |
| [Agent-native ecosystem for planogram building](docs/hld/agent-native-planogram.md) | Target | Specialised AI agents, deterministic guardrails, human approval |
| [Real-time inventory for a QSR chain](docs/hld/realtime-inventory.md) | Chaayos | First in the QSR industry; hub and spoke, event sourcing, predictive café ordering |
| [Software-connected chai making machine](docs/hld/connected-chai-machine.md) | Chaayos | Android orchestrator, in-house MQTT gateway, OTA recipes; milk wastage under 2% |

Every design follows the same structure: context, requirements, architecture, components, key flows, trade-offs, failure modes, observability, outcomes, and what I would do differently. Diagrams are [Mermaid](https://mermaid.js.org/), so they render both on GitHub and on the site.
