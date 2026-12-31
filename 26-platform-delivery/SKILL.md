---
name: "platform-delivery"
description: "Use when delivering platform capabilities and operational readiness."
triggers:
  - "production deployment"
  - "cloudflare hosting"
  - "hosting"
  - "ship"
  - "rollback plan"
priority: 2
pack: "infra"
stage: stable
---

# Platform & Delivery — how every app ships + stays up

**Staged work remains open.** Keep each planned item active through authorized activation, connection to its real consumer and verification of the live result. Improve the app beyond the first working path by closing material workflow gaps and testing failure and recovery. If blocked, pursue safe alternatives and finish independent work. Report the exact blocker, evidence and next action. Preserve access, rollout and safety limits.

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~800 -->

Plan a Cloudflare release from the target bindings through deployment, live verification and recovery of the serving version.

## Hosting (Cloudflare-first, non-inferable)

Prefer ProjectSites.dev when the capability exists. Use Workers and Hono with only the required bindings.
Select D1, R2, KV, Durable Objects, Queues or Workflows by consistency, durability and execution needs. Document exceptions such as Neon via Hyperdrive.

## Prod is the only environment (no staging)

Use local fixtures before production. Launch features disabled with zero rollout. Verify approved synthetic tenants and preserve existing sessions.

## Branching

Keep `main` deployable. Isolate independent changes in worktrees and respect required reviews and protected branches.

## Deploy → prod-verify loop (every change)

- Validate the exact tree. Acquire the per-app release lease before push and hold it through verification or recovery.
- Promote that commit once. Confirm the authorized CDN purge succeeded. Check serving revision, route-specific content, status, headers and asset types.
- Run homepage-first browser journeys and verify persisted outcomes. Attach release evidence per `rules/production-delivery-closure.md`.

## Delivery guardrails

- Resolve the Wrangler target from the repository config. Check non-inheritable bindings before using a named environment.
- Confirm the recovery version works with current state. Worker rollback leaves data in place.
- D1 restoration needs separate authorization. Recover R2 assets from verified retained copies. Follow [release recovery](../08-deploy-and-runtime-verification/SKILL.md#rollback-procedures).

## Delivery

For material work, follow [the parallel delivery workflow](../rules/parallel-multi-swarm-orchestration.md).

- **Domain Swarm Directive** Coordinate provisioning and deployment through the change owner. Check automatic triggers to avoid a duplicate release.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Use `rules/theme-tools-skill-integration.md` and `config/theme-tools-skill-map.json` to select public packages and verify the released consumer.

- **DeepSeek-first parallel dispatch** Route suitable independent changes to OpenCode with DeepSeek through LiteLLM within approved capacity. Record exceptions per `rules/agent-provider-policy.md`.
