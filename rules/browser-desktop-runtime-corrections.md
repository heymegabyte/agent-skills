---
name: "browser-desktop-runtime-corrections"
priority: 2
pack: "platform"
triggers:
  - "browse.tools"
  - "desktop.management"
  - "browser-run"
  - "computer-use"
  - "workflows"
  - "runtime-corrections"
paths:
  - "concern:ai-features"
last_reviewed: 2026-11-27
superseded_by: null
---

# Browser & Desktop Automation Runtime Invariants and SaaS Design-to-Verification Loop

Cross-product runtime corrections and governance invariants distilled from `browse.tools` and shared Cloudflare-first browser/desktop automation platforms. Every worker, workflow, browser operator, and native desktop runtime adapter MUST enforce these 15 runtime invariants alongside the canonical SaaS UI delivery loop.

## 15 Browser & Desktop Runtime Invariants

1. **Browser Run `/script` Session & Error Lifecycle**: Treat Cloudflare Browser Run `/script` execution as an explicit leased session lifecycle. Distinguish script compilation/evaluation faults, navigation timeouts, target detach/crash events, and lease expiration; always release or deterministically close ephemeral contexts on terminal error so zombie browser sessions never leak capacity.
2. **Cumulative vs. Request Usage Deltas**: Separate monotonic cumulative session/run telemetry counters from per-request usage deltas (`deltaMs`, `deltaBytes`, `deltaSteps`, `deltaTokens`). Billing, quota enforcement, and idempotent retries must consume per-request delta receipts keyed by idempotency key rather than re-adding cumulative totals.
3. **HTTP + HTTPS Outbound Destination Enforcement**: Enforce scheme, host, port, and DNS/IP allowlist checks across both `http:` and `https:` outbound requests (including redirects, subresource fetches, webhook callbacks, and CDP/script navigations). Reject private/link-local/metadata CIDRs, non-HTTP(S) schemes (`file:`, `javascript:`, `data:` where prohibited), and cross-origin credential leakage on redirect hops.
4. **Placeholder vs. Provenance-Grounded Extraction Classification**: Classify every extracted field or artifact by provenance (`provenance-grounded` with DOM selector/frame/screenshot/network digest vs. `inferred`, `empty`, or `placeholder`). Never promote synthetic fallback values, template defaults, or ungrounded LLM completions to verified extraction status.
5. **Non-Atomic Combined Snapshot Skew Detection**: DOM accessibility trees, visual screenshots, and network/console state captured across separate CDP or native IPC calls are non-atomic. Tag each sub-capture with monotonic sequence numbers and timestamps; detect skew (`skewMs`, navigation epoch mismatch, or focus/geometry drift) and invalidate or re-snapshot before executing coordinate- or token-bound mutations.
6. **Native Compensation Outcomes**: Record explicit compensation outcomes (`compensated`, `partially_compensated`, `compensation_failed`, `not_compensatable`) whenever a multi-step browser or desktop transaction rolls back. Never report a failed action with unverified side effects as cleanly aborted without logging the compensation receipt.
7. **Persistent Concurrency & Broker Admission**: Enforce tenant, project, and runtime concurrency limits through durable broker admission state (Durable Object / atomic lease store) rather than in-memory isolate counters. Admission must check active lease epochs, TTLs, and queue depth before minting a browser or desktop runtime grant.
8. **Partial Batch Idempotency Reconciliation**: For batch dispatches (multi-URL crawls, multi-action scripts, or batch event ingestion), track per-item idempotency keys and terminal states. Replaying a partially succeeded batch must execute only unresolved items and reconcile prior per-item receipts without duplicating committed side effects.
9. **Provider-Event Bridging**: Normalize upstream provider webhooks, Browser Run callbacks, and native daemon streams into canonical, schema-validated internal runtime events with deduplication IDs, causal trace correlation, and redacted payload envelopes before advancing workflow state.
10. **Bounded 1 MiB Workflow Step State with R2 Spill**: Keep Cloudflare Workflow step return payloads and serialized checkpoint state strictly below the 1 MiB boundary (with safety headroom). Automatically spill large DOM snapshots, HAR traces, base64 imagery, and extraction payloads to private R2 objects referenced by content-addressed digest + scoped artifact URI.
11. **D1 Dependent-Read Consistency**: Use D1 Sessions API bookmark propagation (or serialized Durable Object execution) whenever a mutation is followed by a dependent read across Worker requests or workflow steps, preventing replica read-after-write lag from returning stale lease, run, or approval state.
12. **Rotating Wayland Grants**: On Linux/Wayland desktop automation hosts (`xdg-desktop-portal` / PipeWirescreencast / remote desktop sessions), persist and rotate restore tokens securely, detect invalidated or expired portal grants before run dispatch, and fail closed with an explicit re-authorization blocker rather than hanging on interactive compositor prompts.
13. **EIS Physical-User Pause & Device Lifecycle**: For Emulated Input Server (`libei` / EIS) desktop control, monitor physical HID activity and compositor device revocation events. Immediately pause autonomous pointer/keyboard injection upon physical user preemption, cleanly tear down virtual input devices on lease revocation, and require explicit state re-verification before resuming.
14. **Per-Message Queue Acknowledgement**: In Cloudflare Queues consumers, use explicit per-message `msg.ack()` and `msg.retry({ delaySeconds })` rather than blanket batch success/failure. Isolate poison messages to dead-letter queues with structured error provenance so one transient or malformed message never replays already-succeeded siblings in the same batch.
15. **Clipboard Ownership Preservation**: Treat host and remote desktop clipboards as user-owned state. Avoid clipboard-based text injection whenever direct accessibility/DOM/EIS value setting is available; when clipboard transfer is explicitly authorized, snapshot prior metadata/ownership, scrub sensitive SecretRef material immediately after paste, and restore or clear ephemeral buffers without leaking secrets to clipboard history managers.

## Canonical SaaS UI Design-to-Verification Loop

All new or materially updated SaaS product surfaces across the portfolio follow the strict seven-stage pipeline:

`discovery -> approved Figma/Storybook -> shared source -> Storybook -> template contribution -> adoption -> verification`

1. **Discovery**: Audit existing product surfaces, user journeys, and `@theme.tools/*` catalog coverage before proposing new UI primitives.
2. **Approved Figma / Storybook Contract**: Align on visual hierarchy, tokens, and state coverage (`loading`, `streaming`, `empty`, `error`, `permission`, `cancelled`, `stale`, and responsive breakpoints) against canonical Figma artifacts and Storybook stories.
3. **Shared Source (`heymegabyte/theme.tools`)**: Implement or extend the reusable component, layout, or domain composition in its canonical `@theme.tools/*` package with strict TypeScript contracts and zero vendor-brand package naming.
4. **Storybook Documentation & States**: Publish interactive Storybook stories covering every state, variant, accessibility role, and keyboard interaction contract.
5. **Template Contribution**: Contribute reusable page/workflow compositions back to canonical templates and catalog registries so sibling products inherit the capability.
6. **Product Adoption**: Consume the pinned immutable `@theme.tools/*` package in the target repository (`browse.tools`, `desktop.management`, etc.) via thin domain adapters without local forks.
7. **Verification**: Validate in a real browser across 6 responsive breakpoints, WCAG 2.2 AA contrast/focus checks, contract tests, and live edge deployment verification.
