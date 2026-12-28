---
last_reviewed: 2026-12-21
superseded_by: null
name: "package-preference-registry"
priority: 3
pack: "backend"
triggers:
  - "package"
  - "library"
  - "dep"
paths:
  - "package.json"
  - "**/package.json"
  - "wrangler.toml"
  - "scripts/**"
---

# Package Preference Registry

Use this guide when a feature needs a dependency. A recommendation neither installs the package nor confirms that a particular project uses it.

## Prime principle (OSS-first)

Prefer maintained, accessible open source software when it reduces risk. Check the shared packages in `[[theme-tools-canonical-components]]` before adding a dependency to a product.

## Decision discipline

1. Identify the user need, existing implementation and smallest missing capability.
2. Check the exact release, license, maintenance, security advisories, tests and upgrade path.
3. Verify React rendering, SSR, Worker bindings and bundle impact on the actual target.
4. Record the decision, owner and verification below. Add reusable integrations to the shared package that owns the capability.

## Exclusions

Reject duplicate implementations, abandoned dependencies, commercial-only UI kits and noncommercial licenses. An approved hosted service has its own cost and access review. Keep credentials server-side.

## Decisions

- ✅ Prefer for the named need after checking compatibility.
- ⏳ Defer until a feature justifies the cost.
- 🔌 Put vendor access behind a shared adapter.
- ❌ Reject for new work.

### Native Go CLI / Rust and WASM

- ✅ Use Go for new CLIs. Follow `[[terminal-styling]]` for Cobra, Charm libraries, accessible prompts and machine-readable output.
- ⏳ Choose Rust or WASM for measured benefits on supported targets. Prefer restic and rclone for existing backup and transfer workflows.

### UI / components

- ✅ Follow `[[frontend-stack]]` for React 19, Vite, TanStack Router, Tailwind v4 and SSR or SSG. Compose every surface from `@theme.tools/ui`. Add missing components there first.
- ⏳ Within the shared library, evaluate Floating UI for positioning, Embla for carousels, SortableJS for reordering and PhotoSwipe for galleries. Provide keyboard alternatives.
- ⏳ Use FullCalendar standard plugins only after checking the scheduling library and plugin licenses.
- ❌ Reject secondary component systems and parallel frontend frameworks. Keep Capacitor scoped to mobile shells.

### Tables / data UX

- ✅ Use TanStack Table through the shared UI with `@tanstack/react-table`. Put sort controls inside header buttons and set `aria-sort` on the sorted header.
- ✅ Use TanStack Query for client-side server state. Measure rendering before adding TanStack Virtual to long lists.
- ⏳ Evaluate AG Grid Community only if the shared table lacks a required capability. Check feature licensing and avoid bundling two grid engines.

### Forms / validation

- ✅ Use TanStack Form with Zod 4 and `@theme.tools/forms`. Validate again on the server per `[[zod-everywhere]]`.
- ✅ Use `z.toJSONSchema()` for compatible schemas. Choose `io: "input"` for accepted inputs and test transforms and unsupported types.
- ⏳ Add zod-validation-error, `@t3-oss/env-core` or libphonenumber-js only for uncovered error, configuration or phone validation needs.

### API contracts / OpenAPI

- ✅ Derive contracts from Zod. Use `@asteasolutions/zod-to-openapi` and `OpenApiGeneratorV31` for standalone OpenAPI 3.1 documents.
- ✅ For Hono routes, use `hono-openapi` with `describeRoute`, validation and `openAPIRouteHandler` per the [current example](https://hono.dev/examples/hono-openapi). Check the installed exports when migrating.
- Keep one generated contract per API. Verify request errors and response shapes before generating SDKs.

### Editors / content

- ⏳ Lazy-load Monaco for interactive code editing. Configure real Vite workers, dispose editors and models on unmount and test production worker URLs.
- ⏳ Use Shiki for static snippets, Lexical for rich text, GrapesJS for visual templates, Payload CMS for editorial workflows and pdf-lib for PDF changes.
- 🔌 Isolate Blockly behind a visual programming integration when required.

### Media / files

- ⏳ Combine `@uppy/core` and `@uppy/xhr-upload` with shared upload controls. Handle progress, cancellation, errors and retries. Validate file size and type server-side.
- Use authorized media delivery for private previews. Keep tokens out of URLs.
- ⏳ Evaluate Cropper.js, Compressor.js and Tesseract.js for cropping, compression and OCR. Treat recognized text as untrusted input.

### Audio / TTS / STT / Voice Agents

- 🔌 **VoiceKit** is primary for voice agents, podcasts and narration through `@theme.tools/media-video`. Verify account access, supported voices and remaining credits before paid use.
- ❌ Cloudflare retired `@cf/myshell-ai/melotts` on 2026-11-20. Requests return [410 Gone](https://developers.cloudflare.com/changelog/post/2026-11-05-planned-model-deprecations/). Remove that route and avoid automatic vendor switches.
- ⏳ For local fallback, check the selected [Piper engine](https://github.com/OHF-Voice/piper1-gpl) release and GPL-3.0 obligations. Review each voice’s [MODEL_CARD](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/VOICES.md) separately.
- 🔌 Select VoiceKit, Deepgram or a supported Whisper model for transcription per `[[website-build-doctrine]]`.
- ❌ Keep ElevenLabs disabled.

### Diagrams / viz / maps

- ✅ Lazy-load Apache ECharts for dashboard charts. Provide an accessible summary and data table, respect reduced motion and dispose chart instances on unmount.
- ⏳ Evaluate Mermaid for diagrams, Cytoscape for graphs, Excalidraw for drawing and MapLibre, h3-js or PMTiles for geographic data. Review map data and tile terms separately.

### Motion

- ✅ Use Motion with reduced-motion preferences. Preserve focus and functionality when animation is disabled.
- ⏳ Consider lottie-web or Rive for required authored assets after measuring payload and checking rights.

### Collaboration / sync

- ⏳ Evaluate Yjs or Automerge for concurrent edits and offline reconciliation. Use PartyServer or PartySocket only when existing Workers room handling falls short. Test reconnects and conflicting edits.

### Auth / security

- ✅ Use Better Auth through `@theme.tools/auth`. Preserve established Clerk M2M integrations where required.
- ⏳ Consider `@casl/ability` for complex permissions. Enforce authorization on the server.
- 🔌 Use `@upstash/ratelimit` only for a demonstrated gap in native rate limits.

### Notifications / email / webhooks

- ✅ Reuse psnotify through the shared notifications package for inboxes, preferences and delivery. Follow `[[notifications-email-webhooks-supervisor]]`.
- 🔌 Use Amazon SES for transactional mail and Listmonk for campaigns. Render React Email templates on the server with `await render(...)`.
- ⏳ Evaluate Svix for managed webhooks, postal-mime for parsing and web-push for browser notifications. Verify signatures and handle redelivery.
- ❌ Keep Novu and Resend out of new integrations.

### Database / backend / search / analytics

- ✅ Choose D1, KV, R2 or Durable Objects according to query, consistency and storage needs. Use Drizzle for relational access.
- 🔌 For Neon Postgres via Hyperdrive use a [supported driver such as pg](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-drivers-and-libraries/node-postgres/). Reserve Upstash Redis for an explicit Redis requirement.
- ⏳ Evaluate Typesense, Cube or NocoDB only for demonstrated search, analytics or database-management gaps. Check licensing before selection.
- ⏳ Add Day.js or Pino only when existing date and logging utilities fall short. Test the chosen runtime.

### Observability / testing

- ✅ Use `@sentry/cloudflare` on Workers and consent-aware PostHog events per `[[production-observability-default-on]]`. Scrub sensitive fields before export.
- ✅ Use Vitest for unit tests and `@playwright/test` for browser journeys. Verify the production bundle, keyboard navigation and failure states.

### Payments

- 🔌 Stripe with Link is the default per `[[payments]]`. Use Payment Element for checkout, Billing for subscriptions, Connect for payouts and Terminal for in-person transactions.
- 🔌 Use Square only on explicit request with `emdash.square_requested` set to `true`. Route payment integrations through shared billing adapters.

### Control-flow / FP

- ⏳ Use Effect for complex service concurrency, errors and retry policies. Bound retries to idempotent operations and retain Zod at external boundaries.

### AI / agents

- ✅ Use Cloudflare Agents for stateful Workers agents. Evaluate the official agent starter against shared UI and auth before adopting its patterns.
- ⏳ Use Cloudflare Containers when a workload requires a container. Verify startup, idle behavior and resource costs.
- 🔌 Put AI Gateway, Vectorize and Sandbox SDK behind product adapters. Follow `[[agent-provider-policy]]` for internal CLI routing and keep internal CLI compute off AI Gateway.
- ⏳ Evaluate the AI SDK, Ollama, vLLM, Transformers.js, LangChain.js or LlamaIndex.js only for an unmet capability. Validate structured results, trace requests and handle provider failures.

### Crawling / workflows / automation

- ⏳ Use Inngest or Cloudflare Workflows for durable jobs. Validate input and test idempotency, retry limits, status and trace propagation.
- ⏳ Consider Crawlee for imports. Keep Firecrawl and browser-use behind adapters with documented license and deployment decisions.

## ProjectSites.dev stack

Check `[[projectsites-recommended-stack]]` and the ProjectSites repository’s `docs/STACK.md` for product scope. Apply the shared frontend rules to every surface. Use Orama for generated site search and Cloudflare AI Search for platform search.

## Per-package decision record

Record the need, owner, exact release, alternatives, decision, license, costs and runtime constraints. Include setup, API choices, failure handling, tests, measured impact, upgrade path and rollback instructions.
