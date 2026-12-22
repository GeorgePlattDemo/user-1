# Ingestion doctrine (agent-facing)

Operational specifications for accepting home evidence into User-1 live under the agent skill so coding agents load them on demand without bloating the public README.

**Skill:** [`.agents/skills/stb-home-intake/`](../.agents/skills/stb-home-intake/)

| Document | Role |
|---|---|
| [SKILL.md](../.agents/skills/stb-home-intake/SKILL.md) | When and how an agent rehearses intake |
| [01-Ingestion-Doctrine.md](../.agents/skills/stb-home-intake/references/01-Ingestion-Doctrine.md) | Sources, binder, observations, reconciliation, tool interfaces |
| [02-Governance-Guardrails.md](../.agents/skills/stb-home-intake/references/02-Governance-Guardrails.md) | Specialty site-visit sequence and refusals |
| [03-Helper-Scripts.md](../.agents/skills/stb-home-intake/references/03-Helper-Scripts.md) | Rehearsal dialogues |
| [06-Homeowner-Sovereignty.md](../.agents/skills/stb-home-intake/references/06-Homeowner-Sovereignty.md) | Disclosure rules |
| [09-Industry-Workflow-Conventions.md](../.agents/skills/stb-home-intake/references/09-Industry-Workflow-Conventions.md) | How industry AI stacks differ from this path |
| `scripts/04-gate-rehearsal.py` | Offline gate sequence tests |

Status: working proposal. No live provider connections. Fictional records only.

Public homeowner-facing explanation remains in [04-home/README.md](../04-home/README.md) and [06-custody/README.md](../06-custody/README.md).
