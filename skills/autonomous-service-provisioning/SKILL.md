---
name: "autonomous-service-provisioning"
description: "Use when provisioning accounts, services or scoped credentials."
metadata:
  version: "1.0.0"
  updated: "2026-12-09"
  effort: "high"
  model: "sonnet"
priority: 2
pack: "infra"
stage: "stable"
triggers:
  - "provision service"
  - "create api key"
  - "set up stripe"
  - "new cloudflare zone"
  - "provision database"
  - "sign up for"
  - "create oauth app"
  - "service account"
  - "turn on analytics"
paths:
  - "concern:identity-knowledge-integrations"
---

<!-- budget: ~2400 -->

# Autonomous Service Provisioning

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

## Periodic resource cleanup

- Before opening tabs or windows or starting programs, processes or services, check what you can reuse. Repeat every 15 minutes, at phase changes and at closeout.
- Close finished Browser MCP tabs and other temporary windows by verified ID. Preserve drafts, pending approvals, user tabs and shared applications.
- Stop only idle resources this task launched. Verify ownership and dependencies, shut down gracefully and confirm exit. Follow the periodic cleanup rule in `rules/always.md`.

Wire a new vendor or resource into a project without a human in the loop — but only inside the action boundary below. Provisioning is a governed side effect: it creates durable external state, sometimes spend, and always a credential. Treat every step as idempotent, auditable, and reversible.

## Prime rule

**Check before create. Never print a secret. Never exceed the approved spend. Prove it works live, or it did not happen.** If any of those four cannot be satisfied, stop and escalate.

## Action boundary

| Tier | Examples | Rule |
|---|---|---|
| 🟢 Autonomous | Create a free-tier resource inside an account we already own; add a DNS record to an owned zone; mint a least-privilege key for one app; Stripe **test-mode** objects; read-only probes; re-run an idempotent provisioner | Act, then report and verify |
| 🟡 Approval | Anything that can bill: paid plan upgrade, usage-based service, domain purchase, SMS/voice origination; accepting Terms of Service or a DPA; creating a **new vendor account**; changing nameservers; org-wide or admin-scoped tokens | One-line approval with cost estimate + blast radius |
| 🔴 Forbidden without explicit order | Rotating or deleting production credentials; deleting prod data/resources; granting org-admin; entering real card numbers or third-party PII; disabling billing alerts | Request confirmation; never self-authorize |

Rules of thumb: **money, legal terms, identity (new account), and nameservers are always a gate.** Deleting is never "cleanup" when it is production.

## Missing credential recovery

After approved vault, broker and API checks, try browse.tools where appropriate. For an existing Chrome login use Browser MCP, then cua-driver on an authorized desktop outside Legion. Follow [credential recovery](../../rules/secret-auto-provisioning.md#recover-missing-provider-credentials) before declaring a blocker. Verify the tenant, use protected provider-to-vault transfer and test the actual consumer. Never expose secrets or reuse session cookies.

## Procedure

1. **Preflight** — confirm the vendor is actually needed (existing integration? `@theme.tools/*` engine? free tier?). Confirm master credentials exist: `get-secret <VENDOR>_API_KEY` (Infisical-backed; `bin/fleet-get-secret.py` for fleet). Never invent a key path.
2. **Idempotent lookup** — `list`/`get` by name or tag first. If the resource exists, reuse it and record its id; **never blind-create a duplicate**. Name with `<project>-<env>-<service>` and tag `owner`, `project`, `env` for cost attribution.
3. **Create** — least privilege by default: scoped token limited to the one account/zone/project and the minimum permission set. Test mode before live mode for anything with money.
4. **Store the secret** — Infisical (`bin/fleet-infisical.py`) or Bitwarden is the durable store; Worker runtime secrets go in with `printf '%s' "$VAL" | npx wrangler secret put NAME`. Write local fallbacks `chmod 600`. **Never** echo, log, commit, or paste the value; log only `sha256sum | cut -c1-8` as a fingerprint.
5. **Verify live** — authenticated `GET` returns 200 from the real endpoint; `dig +short` resolves the DNS record; a test event reaches the webhook (Stripe test mode / Resend test send). A 201 create response is not verification.
6. **Record evidence** — post a receipt on the Paperclip issue (schema below) and save created ids for rollback.
7. **Report** — what was created, scopes, estimated monthly cost, verification output, and the rollback command.

## Provider playbooks

- **Cloudflare** — zone, DNS, R2, D1, KV, Workers secrets, scoped API tokens (`POST /accounts/{id}/tokens` with explicit policies). Verify: `dig +short`, `wrangler d1 list`, authenticated API `GET`. Never create an org-wide token when a zone/project-scoped token works.
- **Stripe** — test keys first; create products/prices/webhook endpoints in test mode, then repeat in live **only with approval**. Use restricted keys. Verify with a `4242…` test payment, never a real card.
- **Resend** — add domain → publish the returned SPF/DKIM/DMARC records on the sending zone → `POST /domains/{id}/verify` → test send. Do not send from an unverified domain.
- **GitHub** — fine-grained PAT scoped to one repo with the minimum permissions; `gh` CLI for repo/branch/webhook setup; store the token, never paste it into a URL.
- **Sentry / PostHog / GA4+GTM** — project/app per repo; `bin/provision-analytics.sh <slug> <domain>` is the canonical idempotent implementation (GA4 + GTM + PostHog + Sentry, returns existing ids on re-run) — reuse and extend it instead of hand-rolling.
- **Supabase / Neon** — database per app, separate roles for app vs migrations; connection string to the secret store, never to the repo.
- **Twilio / Square** — number/terminal purchase is 🟡 (bills immediately); verify with a test SMS or a sandbox payment.

## Secret hygiene (non-negotiable)

- Subscriptions CLIs for internal work; vendor keys are **product-runtime** secrets only (`ANTHROPIC_API_KEY`/`OPENAI_API_KEY` never power internal agents).
- Secrets live in Infisical/Bitwarden + platform secret stores; the repo holds names, never values.
- Log redaction is mandatory: no `set -x` around secret-bearing commands; no keys in shell history (`HISTIGNORE`/`read -s`), no keys in issue comments.
- A leaked key is a 🔴 incident: rotate immediately, record the rotation, never wait for approval to revoke.

## Cost guardrails

- Estimate before create; prefer free tier; state the monthly ceiling in the receipt.
- Honor the Paperclip `budget_policies` hard stop; if the account has no spend cap, set an alert threshold before provisioning a metered service.
- A provisioner that can scale (queues, DO, containers, SMS) gets a concurrency/quota cap at creation time, not later.

## Evidence receipt (post on the issue)

```json
{
  "service": "cloudflare",
  "resources": [{ "type": "r2_bucket", "name": "app-prod-assets", "id": "…" }],
  "scopes": ["r2:write:app-prod-assets"],
  "secretRefs": ["INFISICAL:/apps/app/R2_TOKEN"],
  "fingerprints": { "R2_TOKEN": "sha256:1a2b3c4d" },
  "costEstimateUsdPerMonth": 0,
  "verification": "GET /accounts/…/r2/buckets/app-prod-assets → 200",
  "rollback": "DELETE <resource id> (approval required in prod)",
  "runId": "<paperclip run id>"
}
```

## Failure modes

| Symptom | Response |
|---|---|
| Resource already exists | Reuse by id; do not create `-2` variants |
| 401/403 on a master token | Missing scope — request the narrowest added scope, never an admin token |
| Secret would be printed by a tool | Redirect to a file with `chmod 600`, or use stdin; re-check logs after |
| Verification fails after create | Do not retry blindly; inspect the response body, then either fix-forward or roll back the created id |
| Provisioner would exceed budget | Stop; post the cost estimate and request approval |

## Definition of done

- [ ] Resource ids recorded and tagged (`owner`, `project`, `env`)
- [ ] Secret in Infisical/Bitwarden and in the runtime store; value never printed
- [ ] Live verification evidence captured (200 / DNS / test event)
- [ ] Cost estimate stated; spend cap or alert set for metered services
- [ ] Receipt posted on the Paperclip issue with rollback path

## See also

- `27-trust-compliance` — secret hygiene, tenant isolation, CSP/egress controls
- `13-observability-and-growth` — Sentry/PostHog provisioning via `bin/provision-analytics.sh`
- `bitwarden`, `stripe`, `resend`, `github`, `square`, `twilio`, `posthog` — vendor API skills
- `rules/secret-provisioning.md`, `rules/secret-auto-provisioning.md`, `rules/agent-provider-policy.md`

For material work, follow [the parallel delivery workflow](../../rules/parallel-multi-swarm-orchestration.md).

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
