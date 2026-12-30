---
name: "trust-compliance"
description: "Use when reviewing privacy, data deletion, legal pages, email delivery or API error contracts. Covers user-facing problem details, validation and trust requirements."
triggers:
  - "security"
  - "privacy"
  - "legal"
  - "compliance"
  - "csp"
priority: 2
pack: "security"
stage: stable
---

# Trust, Security & Compliance — every app must satisfy

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~1300 -->

Check how the app collects data, enforces tenant boundaries and handles errors against its public promises and security controls.

## Legal & policy

- Ship real `/privacy`, `/terms`, `/accessibility` pages accurate to the ACTUAL data practices — never boilerplate that lies. Publish the tested scope, standard, test date, known barriers and a feedback channel. Use WCAG 2.2 AA as the project target. Determine applicable obligations separately.
- No dark patterns — honest defaults, no forced continuity, no confirm-shaming (Christ-like ethos).

## Data & PII

- Collect the minimum PII needed; never log secrets or PII in plaintext; keep credentials server-side only.
- Verify the requester and applicable rights for export or deletion. Document retention, exceptions, downstream processing and how completion is confirmed.

## Security controls (every app)

- CSP Level 3 `strict-dynamic` + per-request nonce · Trusted Types · HSTS. No inline script without a nonce.
- Zod validation at EVERY runtime boundary (env · API in/out · params · forms · webhooks · queue/DO messages · AI outputs) — validation is a security control, not just typing.
- Validate Turnstile tokens server-side with Siteverify before processing forms. Reject failed checks and request a fresh token after expiry or reuse.
- Verify all links and reject unsafe destinations.
- Tenant isolation: `org_id` on every row + query; 404 (never 403) on cross-tenant access.

## AI-agent security

- Treat all model/tool input as untrusted: defend against prompt injection; authorize every tool call; validate + schema-bind every AI output before use (Contract-First AI). Sandbox generated/risky code before it runs.

## Errors (never leak internals)

- Return [RFC 9457 problem details](https://www.rfc-editor.org/rfc/rfc9457.html) as `application/problem+json`. Use a stable problem type and title, a safe detail and an HTTP status matching the response. Extend with `code`, `correlationId` and validation `errors` as needed. Keep stack traces, SQL and internal identifiers private.

## Email domain authentication

- Check actual envelope, signing and visible sender domains. Verify SPF and DKIM results and DMARC alignment on a controlled delivery. Confirm BIMI prerequisites separately.
- For bulk and marketing mail use [RFC 8058 One-Click Unsubscribe](https://www.rfc-editor.org/rfc/rfc8058.html). Provide an HTTPS URL in `List-Unsubscribe` and `List-Unsubscribe-Post: List-Unsubscribe=One-Click`. DKIM must cover both headers.
- Inspect original headers in an authorized test inbox. Test repeated unsubscribe POSTs and confirm suppression before another campaign. Keep GET requests free of subscription changes.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Domain Swarm Directive**: Verify RBAC, tenant isolation, CSP Level 3, Trusted Types, GDPR/CCPA data export/deletion in Settings, and secret hygiene via adversarial `codex` security review over `opencode` (DeepSeek) implementation shards.
- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Before implementation, load `rules/theme-tools-skill-integration.md` from the agent-skills repository and the entry for this skill in `config/theme-tools-skill-map.json`. Apply catalog-first reuse, upstream contribution, thin-consumer adoption, UI-first theme.tools implementation and test-driven verification, and `@theme.tools/telemetry` routing proportionally to this task.

- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
