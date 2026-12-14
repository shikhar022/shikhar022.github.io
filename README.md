# Shikhar Srivastava · System Designs

High-level designs of the backend and platform systems I have led over 14 years, at **Target, Agoda, Chaayos, HERE and Sapient**.

**Live site:** https://shikhar022.github.io/ · **LinkedIn:** [shikhar-srivastava-024](https://www.linkedin.com/in/shikhar-srivastava-024)

## Designs

| Design | Organisation | Highlights |
|---|---|---|
| [Cache platform at 4 trillion requests a day](docs/hld/cache-platform.md) | Agoda | Multi-tier caching, request coalescing, stale-while-revalidate, tenant isolation |
| [Adaptive rate limiting & request pruning](docs/hld/adaptive-rate-limiting.md) | Agoda | Latency-driven concurrency limits, shedding long-tail partners first |
| [Agent-native ecosystem for planogram building](docs/hld/agent-native-planogram.md) | Target | Specialised AI agents, deterministic guardrails, human approval |
| [Real-time inventory for a QSR chain](docs/hld/realtime-inventory.md) | Chaayos | First in the QSR industry; event-sourced ledger, offline-first cafés |
| [Software-connected chai making machine](docs/hld/connected-chai-machine.md) | Chaayos | Edge gateway, device fleet, recipe rollouts |

Every design follows the same structure: context, requirements, architecture, components, key flows, trade-offs, failure modes, observability, outcomes, and what I would do differently. Diagrams are [Mermaid](https://mermaid.js.org/), so they render both on GitHub and on the site.

## Publishing a new design

1. Copy [`templates/hld-template.md`](templates/hld-template.md) to `docs/hld/<short-name>.md` and fill it in.
2. Add it to `nav` in [`mkdocs.yml`](mkdocs.yml), and to the tables in [`docs/index.md`](docs/index.md), [`docs/hld/index.md`](docs/hld/index.md) and this README.
3. Push to `main`. The [Publish site](.github/workflows/publish.yml) workflow rebuilds and publishes the site to GitHub Pages.

Preview locally:

```bash
pip install -r requirements.txt
mkdocs serve        # http://127.0.0.1:8000
```

## Layout

```
docs/
  index.md          landing page: summary, experience, design index
  hld/              one file per high-level design
templates/          HLD template
profile/README.md   GitHub profile README (copy into the shikhar022/shikhar022 repo)
mkdocs.yml          site configuration
.github/workflows/  publish on every push to main
```
