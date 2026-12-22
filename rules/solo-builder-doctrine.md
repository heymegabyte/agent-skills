---
last_reviewed: 2026-12-21
superseded_by: null
name: "solo-builder-doctrine"
priority: 1
pack: "core"
triggers: []
paths:
  - "*"
---

# Solo Builder Doctrine

Keep work small enough that one owner can build, verify and maintain. Use parallel owners for independent changes and preserve decisions that affect future work.

## The seven clusters

1. [Production delivery](no-staging-doctrine.md). Use isolated fixtures and explicit release checks. A Worker rollback does not restore data or reverse external effects.
2. [Engineering responsibility](ai-seniority.md). Resolve routine choices independently. Respect access controls, required reviewers and evidence gates.
3. [Platform selection](cloudflare-lock-in-is-leverage.md). Prefer the approved Cloudflare services and shared libraries. Record material limits, recovery paths and costs.
4. [Main branch](main-only-branch.md). Integrate on main within policy. Isolate concurrent work and verify the final revision before publishing.
5. [Roadmap](todos-are-roadmap.md). Track confirmed gaps with evidence and acceptance criteria. Keep unfinished work out of shipped user experiences.
6. [Solo workflows](solo-rituals-eliminated.md). Replace recurring meetings with concise records. Retain incident learning, required review and publication authorization.
7. [AI integration](agent-provider-policy.md). Use the approved provider for each task. Validate generated output and tool permissions at the boundary.

## Delivery checks

- Confirm the user journey, applicable quality gates and current deployment owner. Protect production users and isolate test data.
- Exercise recovery before relying on it. Check compatibility with current bindings and schemas, backups and irreversible side effects.
- Use [verification evidence](verification-loop.md) to report release state. Distinguish changes in source from a running release.
- A solo workflow still respects privacy, repository visibility, required approvals and requests to stop.
