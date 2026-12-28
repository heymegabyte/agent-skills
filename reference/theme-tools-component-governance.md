# Canonical Components, Themes, and Approval

## One canonical UI & shared-utilities home (`@theme.tools`)

- Author shared UI, tokens and reusable behavior in `heymegabyte/theme.tools`. Use capability names for packages. Keep tenant data, credentials, API calls and entitlement decisions in the host. Pass typed inputs and authorized actions to components.
- Start with `ui.theme.tools` stories and the source package. Look for an existing variant, then extend the shared component when a gap is real. Keep route composition local. Preserve licenses, attribution and third-party notices.
- Record the need, alternatives, owner, affected consumers and acceptance tests for an addition. Apply the project's approval rules before changing a public contract or publishing. Keep unrelated working changes intact.
- Publish explicit exports, peer ranges, changelog, migration and rollback instructions. Qualify the latest compatible release against the consuming app and record its exact resolution in the lockfile. Keep published customer revisions reproducible.

## Catalog selection and runtime delivery

- Make the full editorial catalog available for build-time selection. Match content, supported props, accessibility and theme to an entry. A simple page may need only one renderer. Inspect the emitted chunks and CSS before adding a registry to any client.
- Resolve `@theme.tools/blog/components-registry` in the consumer. Check `COMPONENT_TYPES`, `renderComponent` and `ALL_BLOG_CSS` in that version. Verify an actual render, an unsupported type and a malformed payload. Validate data before rendering and test output escaping.
- Check the [package exports](https://nodejs.org/api/packages.html#package-entry-points) under the target bundler and runtime conditions. If the public subpath is absent, qualify a compatible release or add the export upstream. Avoid private source imports and guessing the root barrel.
- Keep preview bundles small. Send the selected graph and load needed renderers and styles. Reserve space during loading. Test slow and failed chunks, including the fallback without client JavaScript.

## Universal navigation, logo and account controls

- Follow `rules/universal-mega-menu-navbar.md` across public routes and dashboards. Check the public exports for the shared navbar and `BrandLogoLockup`. Respect approved wordmark-only exceptions. Use existing approved artwork or the authorized Ideogram workflow for a new emblem.
- Use a single [navigation disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/) with a named button, expanded state and ordinary links. Verify Enter, Space, Tab, Escape, focus return and touch dismissal. Keep closed links out of the tab order.
- Provide the same featured preview on focus and hover without moving focus. Allow dismissal and touch navigation without a preview. Keep the project’s primary action consistent. Match the account slot to actual session state, including a named sign-in action or account button with avatar where supported. Never rely on the avatar alone.

## The 28 default libraries

The first column uses the policy roles from [platform-stack.json](platform-stack.json). The second records package names at theme.tools revision `31ab35b1`. Verify the resolved manifest, [packed files](https://docs.npmjs.com/cli/v11/commands/npm-pack/) and public API before adoption. These checks describe intended use. They do not certify published versions, runtime support or performance.

| Policy role | Package name | Use and verification |
| --- | --- | --- |
| `@theme.tools/themes` | `@theme-tools/themes` | Switch themes without losing focus or flashing the wrong palette. |
| `@theme.tools/ui` | `@theme-tools/ui` | Compose navigation and controls. Check keyboard, touch and loading states. |
| `@theme.tools/blog` | `@theme.tools/blog` | Select editorial renderers by content type. Verify escaped output and required styles. |
| `@theme.tools/catalog` | `@theme.tools/catalog` | Resolve component IDs and versions. Reject unknown entries. |
| `@theme.tools/testing` | `@theme-tools/testing` | Run consumer journeys with explicit browser and viewport coverage. |
| `@theme.tools/workflows` | `@theme.tools/workflows` | Resume interrupted jobs. Replay a step without repeating its effects. |
| `@theme.tools/integrations` | `@theme.tools/integrations` | Connect accounts. Test revocation and tenant boundaries. |
| `@theme.tools/social` | `@theme.tools/social` | Schedule a post. Check media rights and prevent duplicate publication. |
| `@theme.tools/scheduling` | `@theme.tools/scheduling` | Book across time zones. Reject a conflicting reservation. |
| `@theme.tools/signing` | `@theme.tools/signing` | Collect signatures. Verify signer authorization and document revision. |
| `@theme.tools/forms` | `@theme.tools/forms` | Validate submissions on the server and associate errors with fields. |
| `@theme.tools/links` | `@theme.tools/links` | Resolve short links. Check redirect policy and disabled destinations. |
| `@theme.tools/keys` | `@theme.tools/keys` | Issue scoped access. Test revocation and quotas without logging keys. |
| `@theme.tools/notifications` | `@theme.tools/notifications` | Route alerts. Honor preferences and deduplicate retries. |
| `@theme.tools/crm` | `@theme.tools/crm` | Manage contacts. Verify isolation and consent on export. |
| `@theme.tools/inbox` | `@theme.tools/inbox` | Route conversations. Check attachment access and assignment changes. |
| `@theme.tools/billing` | `@theme.tools/billing` | Meter usage. Replay billing events and reconcile totals. |
| `@theme.tools/status` | `@theme.tools/status` | Show service health. Distinguish stale data from recovery. |
| `@theme.tools/kb` | `@theme.tools/kb` | Search documentation. Check visibility before returning excerpts. |
| `@theme.tools/dataplane` | `@theme.tools/dataplane` | Share protected documents. Verify expired links and revoked grants. |
| `@theme.tools/telemetry` | `@theme.tools/telemetry` | Correlate events. Test redaction and provider outages. |
| `@theme.tools/auth` | `@theme.tools/auth` | Restore sessions. Check sign-out, expiry and access denial. |
| `@theme.tools/flags` | `@theme.tools/flags` | Gate rollout. Verify defaults and server authorization independently. |
| `@theme.tools/agent-ui` | `@theme.tools/agent-ui` | Render agent interactions. Require confirmation for sensitive tool actions. |
| `@theme.tools/seo-geo` | `@theme.tools/seo-geo` | Generate metadata. Validate canonical URLs and structured claims. |
| `@theme.tools/media-video` | `@theme.tools/media-video` | Render media. Check licensing, captions and fallback playback. |
| `@theme.tools/crawl-research` | `@theme.tools/crawl-research` | Fetch source material. Apply destination policy at every redirect. |
| `@theme.tools/i18n-a11y` | `@theme.tools/i18n-a11y` | Localize content. Check RTL, long translations and keyboard order. |

## Thin-shell manifest and runtime adapter

For a v2 consumer, validate `theme.tools.json` against its installed schema and compare the screen, section, component and version mappings with `src/theme-tools-thin-shell.ts`. Check the documented generator and its public export before running it. Review the diff, regenerate twice and require stable output. Test missing IDs, incompatible schemas and fallback rendering. Confirm actual route usage before claiming migration.

## Visual verification

- Inspect rendered screens across representative widths, themes and interaction states. Record visual defects and recheck after fixes.
- Keep design assets connected to canonical component implementations when the project uses them.

- Use [interaction tests](https://storybook.js.org/docs/writing-tests/interaction-testing) for state changes and [visual tests](https://storybook.js.org/docs/writing-tests/visual-testing) for regressions. Pair [automated accessibility checks](https://playwright.dev/docs/accessibility-testing) with keyboard and assistive technology review.

## Storybook and library governance

- Compose framework-specific catalogs into `ui.theme.tools`; publish immutable version URLs and machine-readable component manifests alongside stories.
- Each catalog entry carries ID, package/import, version, props schema, allowed children/slots, variants, accessibility rules, compatible themes/frameworks, examples, and ownership.
- For nonvisual shared libraries, use a lightweight package catalog with TypeDoc/API documentation, executable examples, contract tests, runtime compatibility, dependency/consumer graph, and release status. Storybook demonstrates visual behavior; it does not manage dependency resolution.
- Prefer the existing workspace/release tooling. Add a full developer portal only when its measured value exceeds maintenance cost. Do not introduce a second component authority.
- CI must check registry provenance, exports, package contents, story/state coverage, accessible interactions, version compatibility, consumer contract tests, and distributable documentation.
- Exercise the same public exports used by applications in Storybook interaction tests. Build the catalog from the release revision and fail the check if test execution rewrites tracked generated metadata or the distributable catalog contains machine-local source paths.
- Record the catalog deployment separately from the package release. After deployment and cache invalidation, compare the live catalog index and representative changed story assets with the build digests, then open the changed stories in a browser. Verify each consumer with a clean registry install pinned to the released version and exercise its actual integration path. An archive rehearsal is useful evidence for prepublication compatibility.
- Before full release qualification, regenerate and check the package inventory and inspect the packed runtime dependency closure. A workspace dependency version can change a downstream archive's published manifest even when that package's source is untouched. Give every changed archive a new immutable identity, then verify the exact cohort and consumer lockfiles before publishing or adopting it.
- When a Worker serves shared server-rendered components, exercise the bundled renderer in the Worker runtime as well as the browser. Verify that primary navigation works without JavaScript. Recheck current publication or access policy after an asynchronous renderer load before returning revocable content.

## OnePrompt: manifest-first progressive generation

- Build initial sites from a pinned `theme.tools` theme and the component catalog at `ui.theme.tools`. Resolve a small likely component set; do not load the entire catalog into every preview.
- Run research concurrently with composition planning. Render a truthful theme shell and general layout as soon as a valid component plan exists; do not wait for all copy, imagery, code, or research to finish.
- Represent pages as a validated component graph: stable node/stack IDs, component/version references, typed props, child IDs, theme reference, revision, and content provenance. Keep presentation and tenant data separate.
- Use explicit build states: queued, researching, waiting-for-content, streaming, validating, ready, failed, cancelled, and stale. Component stories must demonstrate applicable states through shared build-state wrappers.
- Keep the last valid content visible while updating; reserve media/layout dimensions. State changes must be accessible and reduced-motion-safe. Never present guessed facts, fabricated testimonials, or fake completion percentages as verified content.
- Stream bounded, validated patch envelopes with session/site identity, idempotency key, base revision, next revision, and stable target IDs. Apply accepted patches atomically and support ordered replay/reconnection.
- The existing `rules/event-sourced-build-progress.md` remains the ordering/durability contract; replace its legacy component-source references with this rule's canonical sources.

## Draw-to-edit and minimal updates

- Before registration/claim, support rectangle, lasso, and keyboard/outline selection of preview elements, then a prompt scoped to selected component/stack IDs. Preserve this capability after registration where authorized.
- Resolve coordinates to stable IDs inside the preview renderer; account for iframe coordinates, scrolling, zoom, responsive layouts, nested components, and overlapping selections. A screenshot/coordinate is not an authorization grant.
- Plan the smallest **semantically sufficient** patch: update props before swapping a component, update a component before replacing a stack, and replace a page only when the request requires it.
- Preserve unrelated stacks, stable keys, focus, scroll, unsaved edits, and interactions. Expand scope only for necessary shared dependencies; global theme requests may legitimately affect many stacks.
- Show immediate local acknowledgement and precise loading/error indicators on affected regions. Apply validated manifest/content changes without generating source files, installing packages, or rebuilding the application.
- Code generation is an escape hatch for genuinely new behavior/components. Add reusable visual behavior to the canonical library under the approval gate; never execute arbitrary AI-produced code/HTML in the host shell.
- Require optimistic-concurrency checks, allowed-target checks, atomic validation, undo/redo, cancellation, request idempotency, and tests that unrelated nodes remain unchanged.
- Anonymous drafts use short-lived, scoped server-authorized sessions, quotas, abuse protection, private/noindex previews, and an atomic claim/ownership transfer. Never require registration merely to try the authorized draft editor.

- Supply [single-pointer alternatives](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) as well as keyboard selection. Test tap-to-select and explicit move buttons. Recheck ownership and revision on the server for every edit and undo.

## Platform and integration requirements

- OnePrompt is Cloudflare-first: Workers for Platforms for isolated customer execution; trusted control plane separate from generated code; per-site/environment resource resolution and least-privilege bindings.
- Preserve distinct Preview and Production resources, with Preview editable by default and Production read-only. Never treat a shared R2 prefix as equivalent to dedicated bucket isolation.
- Native editor integration may replace the bolt.diy shell iframe incrementally. Generated customer previews remain isolated on a separate origin with restricted iframe permissions and validated messages.
- For [cross-window messages](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage), target a known origin and verify sender origin, window, session and payload. Reject unknown senders, replayed revisions and overlarge patches. Keep privileged channels away from opaque origins.
- Integrate all seven explicitly requested systems: **Cloudflare, PostHog, Sentry, Google Analytics 4, Google Tag Manager, Langfuse Cloud, and Promptfoo**. Older tier defaults do not exempt OnePrompt.
- Assign ownership: Cloudflare execution/routing/infra telemetry; PostHog product analytics and experiments; Sentry errors/traces/releases; GA4 acquisition/key events; GTM governed marketing-tag delivery; Langfuse Cloud AI traces/prompts/scores/cost; Promptfoo repeatable evaluation and red-team gates.
- Use one typed event contract, redacted adapters with [consent defaults](https://developers.google.com/tag-platform/security/guides/consent) applied before tags fire, a shared correlation scheme, environment separation, bounded retries, and configurable sampling. Do not duplicate pageviews, identity merges, replay capture, or LLM costs across sinks.
- Separate platform instrumentation from customer-site integrations. Keep secret keys server-side and scope vendor credentials/projects to the correct customer. A disabled optional sink must not break editing.
- Installation is not integration completion: require observed test events, real traces, source-map/release verification, funnel validation, and recorded evaluation results in the intended environments. Report credentials/approval/account limitations explicitly.
- Absorb permitted Activepieces capabilities into a **reusable Cloudflare-native library**: runtime-independent contracts, Cloudflare execution adapter, connector adapters, canonical UI, and host SDK. Prove consumption by a second app; do not claim the existing Redis/process-based runtime runs unchanged on Workers.
- Features exposes optional capabilities and usage. Separate enablement, server-side authorization, purchased entitlements, and rollout/experiment flags. Security, consent, isolation, and basic accessibility are never paid gates.

## Bounded improvement loop

- Audit evidence → rank high-value recommendations → implement a coherent authorized slice → test → review → repair → update evidence and backlog.
- Prefer fewer powerful abstractions and simpler operation over speculative feature count. Rank by user value, risk reduction, reuse, latency/cost, effort, and reversibility.
- Continue while a demonstrably high-value, authorized, testable improvement remains within the task's scope. Stop at an explicit approval/credential/runtime boundary or when remaining ideas do not justify their cost/risk.
- Never claim perfection, exhaustive repository coverage, passing unrun tests, completed vendor integration, or deployed behavior from documentation alone. Preserve the exact residual backlog and next acceptance gates.
