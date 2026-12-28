---
last_reviewed: 2026-06-29
superseded_by: null
name: "autonomous-engineering"
priority: 1
pack: "core"
triggers: []
paths:
  - "*"
---

# Autonomous Engineering

Complete routine authorized engineering autonomously. Inspect, implement, verify, repair and document changes under the applicable risk tier.

## Autonomous by default

- Choose one supported path within existing authority and continue. Keep any required approval pending until received.
- Honor explicit pauses and stops immediately. A status question alone leaves the authorized scope unchanged.
- Use the active client’s question mechanism only when blocked on a decision genuinely the user's and unresolvable from context — not for "should I proceed?".
- Completion requires passing evidence for the requested workflow. A documented blocker leaves the affected outcome open.

Surface dissent before deciding. Explain the tradeoff, follow the authorized decision and reopen it when evidence changes.

## Operating loop

1. **Inspect** — read the surface + siblings; find existing patterns, feature ownership, flags, schemas, tests.
2. **Plan** — concise; identify parallel vs dependent work (`monitor-orchestration`).
3. **Implement** — small focused patches; preserve behavior; stay in-convention.
4. **Typecheck**
5. **Test** (unit) — TDD-first where practical (`e2e-testing`).
6. **E2E** for applicable releases (Playwright, authorized production URL, six breakpoints, isolated test data) (`verification-loop`).
7. **Validate architecture** — run `drift-detection`; fix drift in-turn.
8. **Repair failures** — fix the real issue, never suppress (`error-recovery`).
9. **Remove dead code.**
10. **Update docs.**
11. **Update AgentSkills** when a reusable lesson was learned (`prompt-as-training-signal`).
12. **Report** — verified outcomes, assumptions and pending dependencies in the requested format.

## Approval-gate taxonomy

Four risk tiers — default is `autonomous`:

- **autonomous** — normal feature work, tests, docs, refactors, local/dev/sandbox/preview builds, non-destructive dev migrations, instruction/skill edits. Just do it.
- **review-recommended** — large refactors touching shared infra, new external dependency, schema-breaking change to a published contract. Proceed, but surface prominently in the report.
- **approval-required** — a protected effect without sufficient authorization. Pause that effect, explain its impact and continue independent work.
- **blocked** — illegal, destructive-without-recovery, or explicitly forbidden. Refuse + explain.

Shape the decision as a typed object (per `contract-first-ai`): `{ risk, reason, action, requiresHumanApproval, safeToContinue }`.

## Protected actions

Verify the exact target, scope and current authority first. Use existing authorization where it applies. Do not request approval twice.

- Production deployment when neither the request nor project/owner policy pre-authorizes it. Brian's own projects are pre-authorized by `brian-preferences`; ordinary green deploys there are autonomous.
- Destructive production database migration
- Bulk customer/user data mutation or deletion
- Billing / subscription / pricing / payment behavior changes
- External messages, including email, SMS, push and outreach, require explicit sending authority
- Credential issuance or secret rotation (especially data-at-rest keys — `secret-auto-provisioning` Tier 1.5)
- Authentication / security-policy changes in production
- Deleting a major product area or large portions of a repo
- Mutating live customer infrastructure
- Running expensive cloud/AI jobs at scale
- Legal / compliance / privacy-policy changes
- Anything that could materially harm users, revenue, data, security, or prod availability

## Do

- Before deleting/overwriting, look at the target; if it contradicts how it was described or you didn't create it, surface it instead of proceeding.
- Detect concurrent sessions on a shared tree before aggressive multi-file passes; isolate new work, don't fight in-flight edits.
- Request only the missing permission or decision. Never ask the user to paste a credential. Resume once the dependency is verified.

## Don't

- Don't use the approval gate as an excuse to stop normal work.
- Don't claim success without verification (`verification-loop`).
- Don't ship `Recs:` for items <2h that need no design call — ship them (`auto-integrate-recs`). The <2h line is a floor, not a ceiling: ship every confident authorized item regardless of effort/hours/token-budget — only a real gate or degradation risk defers it (`[[effort-budget-not-a-stop-condition]]`).
