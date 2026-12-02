# Promote the Megabyte RTK workflow caller

## Problem and evidence

Megabyte main `afa4861dac9b1ba14f6c1dd2285eaabb9a23a551` pins the older shared caller `1b470770`. The corrected shared workflow at `710b94f1` has verified completion and real filtered outcomes on three other callers. Megabyte's workflow is an independent change because production is served by its multi-Worker Cloudflare router and requires a separate verification and publication.

An isolated checkout resolved the tracked cloudflare-os submodule at `c3973908df0a7e6f0533497fcfa61f885e47f67a`. The configured package mirror returned HTTP 502 for exact public platform tarballs. The public npm origin returned HTTP 200 for the two sampled failures. The candidate uses the same frozen lock and verifies the build against those authorized public sources.

## Outcome and ownership

The Megabyte change owner updates both immutable workflow references and preserves the existing schedule, runner, permissions, and provider selection. Verify the exact candidate with the production deployment preflight, push main, publish the live router and its required dependencies through the established deployment workflow, purge the required URLs, and capture live edge and hosted runtime evidence.

## Acceptance

- Frozen dependencies, the pinned submodule, production build, repository check deployment, and workflow lint succeed.
- The intended production deployment is active, and the custom-domain URLs return the expected status and media types following cache purge.
- A real canary records the actual runtime and expected tool-output classification. Hosted artifact delivery and scheduled dispatch are evidenced separately.

The frozen public-registry install passed using pnpm 11.17.0, and all nine build targets succeeded. The production preflight reached the test matrix and failed because the fork's inherited Vite+ task adds Vitest 5's `--no-fsModuleCache` argument to the error-reporting suite, while the outer workspace deliberately pins Vitest 4 for the Cloudflare test pool. Use the error-reporting package's existing `test:run` script from the outer test matrix and keep the other tests in the cached Vite+ task.

The production baseline serves the public router health route at `/health` and the Apple icon at `/icons/apple-touch-icon.png`. The estate's required aliases `/api/health`, `/og.png`, and `/apple-touch-icon.png` currently return 404 or the SPA HTML fallback. That edge contract gap has its own proposal because it predates the caller promotion.

The local exact candidate is `bff3b5c8eedcb8d30173f0894829a6365c791a87`. It passed actionlint, 260 repository tests, the three Vite+ test targets, and the 23 existing error-reporting tests. The deployment preflight then built the separate locked fork workspace and failed at the Workshop frontend typecheck with 169 diagnostics. Examples include missing `AdminSettingsView` and `InputCapsule`, and incompatible `AiGatewayInfo` test fixtures. The same fork revision is still the default branch tip. Recent preview runs at this revision were skipped. Wrangler dry-run was never reached. The candidate and proof logs are retained in `rtk-megabyte-candidate.rbTNOkOAQy`. Nothing was pushed or deployed.

Current GitHub readback shows Megabyte main remains `afa4861d` and its `cloudflare-os` submodule still matches the fork's `megabyte-os` tip `c3973908`. The most recent scheduled upstream contract run `46469073363` executed zero steps. GitHub's check annotation cites recent failed payments or the configured spending limit. This hosted gate supplies no new typecheck evidence for the pinned fork. The live required-path check still finds HTTP 404 at `/api/health` and HTML at the three requested image URLs. The deployment and edge gates remain open.

The retained clean candidate still resolves to `bff3b5c8` with Workshop fork `c3973908`, and GitHub confirms the public main submodule and the fork default branch still point to that same revision. The fork's latest hosted contract still has zero executed steps. Inspection of the pinned source separates two diagnostics. `AdminSettingsView` is exported by Workshop shared and imported by other frontend files, while `AdminPage.tsx` references it without a matching import. `InputCapsule` appears as a type reference in `ChatInterface.tsx` without a tracked declaration in the searched frontend and shared source trees. These are source-level issues, so another frozen install of the same pin is unlikely to clear them. The remaining diagnostics still require full typecheck triage. This audit did not modify the candidate, tracked submodule, or live service.

A focused rerun in the retained clean fork used its installed TypeScript 7.0.2 command, `node_modules/.bin/tsc --noEmit --project packages/workshop-frontend/tsconfig.json --pretty false`. It exited 1 with the same 169 diagnostics across 22 files. `ChatInterface.tsx` accounted for 103 and `AdminPage.tsx` for 15. The leading categories were 80 unknown names, 26 implicit-any parameters, 18 missing properties, and 17 unknown names with suggestions. This confirms the failure is reproducible without entering deployment and extends across more than the two previously identified symbols. No install, source change, deployment, or cache purge was needed for the readback.

Comparing the two parents of Workshop merge `193dc5fa` located both missing definitions or imports. The fork parent `baac334f` contains the `InputCapsule` interface in `ChatInterface.tsx`, and the upstream parent `454584cd` imports `AdminSettingsView` in `AdminPage.tsx`. Neither line is present in the merge result or at the pinned fork tip `c3973908`, while references remain. This identifies merge reconciliation as the repair path for the two confirmed failures. The merge also differs from the current pin in its frozen lockfile, so testing an older tree with the current installed dependencies would not establish a deployable revision. Any proposed repair still needs the full frontend typecheck and existing production preflight.

The focused typecheck reported 97 unresolved-name occurrences across 55 distinct names. Comparing declarations on both sides of the merge found a group specific to the fork parent's composer and attachment behavior. It retains `MAX_PENDING_ATTACHMENTS`, `autoResizeTextarea`, `InputCapsule`, `PendingAttachment`, `formatTokensFromDraft`, and `slashCommandFromDraft`, while neither the upstream parent nor the pinned frontend/shared source contains those declarations. Those six names account for 20 errors. Other repeated names, including `CAPSULE_LOGO_SLOT`, `spliceComposerToken`, and `snapCaretOutOfRanges`, still have declarations in the pinned tree, so those need import or scope reconciliation. Reconcile the fork composer behavior and the existing extracted modules before attempting broad type substitutions. A full typecheck remains the acceptance gate because these 97 occurrences are only part of the 169 diagnostics.

## Combined dry-run and rollback baseline

With the frozen outer and fork installs, the combined frontend, router,
backend, and workflow candidate passed `pnpm check` and completed all
18 Wrangler dry runs. This verified the candidate before the additional
quick-model policy patch. That patch has since been applied to the
outer checkout, and a fresh exact-candidate preflight is active there.

Read-only authenticated Wrangler queries captured all 18 production
deployment identities in the private artifact
`production-worker-snapshot-ckxvie96.json`. At capture, the router served
version `6d9f4f9a-3246-4fc6-a39e-9fe4e8352d0b` and the backend
`ef75c77d-23f5-4ffb-8eef-82c7e32a3b2a`, both at 100 percent.
Current edge probes still found HTML at root image paths and 404 at
`/api/health`. The built candidate contains the expected SVG and PNG
artifacts. No production resources were changed.
