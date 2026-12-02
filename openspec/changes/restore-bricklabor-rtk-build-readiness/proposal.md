# Restore Brick Labor build readiness for RTK promotion

## Problem and evidence

The authorized caller rollout requires a verified production build. A clean worktree at `85b6c804` using the repository CI command `bun install --frozen-lockfile` initially failed because the Volta shim could not resolve a workspace path in a Workerd postinstall. With the existing Node 24.22.3 binary first on the process PATH, Bun migrated the tracked npm lockfile and installed 186 packages successfully. The Worker build then failed preparing generated inputs because `scripts/build-city-pages.mjs` imports `@theme.tools/billing`, which was absent from the inspected manifest, lockfile, and vendored tarballs.

## Scope and acceptance

Resolve the canonical billing package location and its two required exports. Declare and lock the approved source through Brick Labor's dependency workflow. From a clean checkout, verify the frozen dependency install, Worker and production builds, then promote the pinned RTK caller with the required deploy, purge, and edge checks. Preserve unrelated dependency versions. GitHub-hosted CI currently has a separate payment or spending-limit blocker.

Canonical theme.tools main revision `686b720d` declares `@theme.tools/billing` 1.0.2. The `./hourly-labor-pricing` export and `./field-service/*` export pattern cover both imports. Source inspection verified the four named exports Brick Labor uses. The package requires its distribution build and workspace dependencies on shared-utils and scheduling. The configured local mirror returned HTTP 502 for package metadata, and the public npm version endpoint returned HTTP 404. The source contract is verified. An approved built artifact or a verified package publication is still needed before adding it to Brick Labor's lockfile.

The canonical package distribution workflow run `46366036457` had zero executed steps because of GitHub's billing gate, and no existing distribution artifact was listed. A clean clone of `686b720d` nevertheless passed the frozen filtered install and the topological distribution build with `pnpm -r --filter @theme.tools/billing... run build:distribution`. The billing-only build initially failed because dependency declarations had not been generated. The canonical `pnpm pack` commands produced billing 1.0.2, scheduling 1.0.2, and shared-utils 1.0.24. Billing's archive contains both required runtime modules and declaration files and pins the two exact workspace dependency versions. Its SHA-256 is `e7fee3740289b2d50d469aa01908eeb81e2e07a94327159dd8ded53193f0e7e2`. The clean source clone and private artifacts are retained in `rtk-theme-billing.bXrGkGdtnw/.git/rtk-billing-artifacts` for the Brick Labor consumer build. These locally built artifacts have not been published or integrated into the consumer.

A clean Brick Labor consumer worktree installed the three canonical tarballs and resolved the billing runtime. The Worker build then stopped on the distinct import `@theme.tools/shared-utils/field-service-platform-standards`. The canonical archive is named `@theme-tools/shared-utils` and exports that subpath. Scanning package specifiers in scripts and workers found eight undeclared dot-scope packages after installing the candidate tarballs: agent-ui, crm, i18n-a11y, notifications, seo-geo, shared-utils, telemetry, and workflows. Several are used directly by the build or Worker. The next consumer candidate needs to resolve those imports against the canonical package manifests and lock the full graph. The modified disposable worktree `rtk-bricklabor-consumer.eJXuvbpLce` is retained for this diagnosis. No consumer changes were committed or deployed.

The isolated consumer now resolves the remaining Worker imports using distributions built and packed from the same canonical revision. The candidate adds agent-ui 1.0.3, crm 1.0.9, i18n-a11y 1.0.2, notifications 1.0.2, seo-geo 1.0.4, telemetry 1.1.11, workflows 1.0.10, integrations 1.0.10, and forms 1.0.2 alongside the billing closure. The shared-utils alias maps the dot-scope spelling in consumer imports to the canonical hyphen-scope artifact. A package-specific override resolves the nested integrations version to its local archive. A fresh dependency-only directory containing the candidate manifest, Bun lockfile, and vendored archives passed `bun install --frozen-lockfile` with 1,894 packages. The lockfile is currently ignored by Brick Labor and will need to be tracked or replaced by an equivalent reproducible dependency record before promotion.

The Worker typecheck passed. The full production build then stopped at the web typecheck with seven diagnostics across six missing admin module paths under `@theme-tools/ui/field-service/components/admin/`. Brick Labor vendors UI 1.0.74. Canonical UI 1.0.96 declares the field-service wildcard export and contains the admin sources at revision `686b720d`. The isolated candidate must verify their packaged exports, finish the production build, and pass the Wrangler dry-run before the caller pin can be promoted.

Canonical UI 1.0.96 and themes 1.0.10 built and packed from the frozen source. The UI archive SHA-256 is `6569180b3221a7e04c71b4437c486727a1aa69ce9f2a9a0b09c3fcd4c9652d5c`. The themes archive SHA-256 is `e911eb5ba7d08ac8614769855c98928124f7821a3f7118d6b8614629f0b17656`. Updating the existing UI dev dependency resolves all six missing paths. Two consumer re-exports retain their default interface by aliasing the canonical named exports. The web typecheck then passed and Vite found an unresolved dot-scope theme CSS import. The candidate now uses the package's canonical hyphen-scope CSS export. The caller pin to `710b94f1d102493243d351b2c066063acfb1bf4d` passes actionlint in the disposable worktree.

## Delivered verification

Brick Labor main advanced from `85b6c804` to `0bf4d6f4a4545a09c5d4ac622f09142f7bbddf92`. The candidate replaced the stale npm lock with the text Bun lock used by CI. Its third-party archive URLs resolve through public npm and canonical theme dependencies use exact local archives. The portable graph passed a frozen install with an empty Bun cache, resolving 1,891 packages. Nx 22.7.4 rejected Bun 1.4.4's version 2 lockfile. The equivalent version 1 lock passed Bun's frozen validation, Nx project graph loading, and the exact-commit production build. The two Wrangler configurations explicitly map the five app-local imports used inside the packaged workflows bundle.

The Worker and web typechecks, 26 focused unit tests, brand and migration validators, drift audits, and workflow lint passed. The production build passed including its performance gates. Production and development Wrangler dry-runs both completed. GitHub-hosted CI run `46451919340` failed before executing any step.

Wrangler published `cdc77c4e-d208-47ac-93b0-f2afba0c25e1` and its trigger configuration. A subsequent deployments query confirmed 100% traffic on that version. The Brick Labor zone's dashboard recorded a URL purge for `/`, `/api/health`, `/og.png`, `/favicon.svg`, and `/apple-touch-icon.png`. All five returned HTTP 200 with their expected media types. The homepage referenced the candidate's hashed frontend asset, and all three image bodies matched the built bytes. The public status API reports the canonical workflows package stamp `a12171f7` and describes payments as degraded. The consumer stamp mismatch is tracked in the separate Worker build attestation proposal. The prior deployment's status could not be compared because both version preview hosts returned HTTP 403.

Hosted manual canary `46452391119` ran the pinned shared workflow on `ubuntu-proxmox-primary-01`. Readiness, execution, completion-record validation, and the cost rollup passed. The requested DeepSeek lane ran through the observed Claude DeepSeek route and returned exit 0 after 174.48 seconds of wrapper time. The base and result commits both equal `0bf4d6f4`. The supervisor retained one persisted filtered result from one confirmed eligible command across 20 completed Bash payloads. There were 16 exact, two unqualified, and one raw payloads. Across those observed payloads, the adapter measured 88,900 raw and 55,138 presented bytes. The provider stream reported 122,948 input tokens, 2,636,928 cache-read input tokens, and 19,628 output tokens. This single run had no paired control. GitHub artifact storage quota blocked upload. The full report and actual provider usage remain in the private runner log. The separate GitHub-hosted CI run failed before starting because GitHub reported a payment or spending-limit restriction.

Brick Labor main advanced from `25f28731` to `96a13248aed8520936bc41ae17c5c8b7b9d36ce1` and now pins `941069bcde0d497660f0d091275cc2567762f98e` in both caller fields. Cron and runtime inputs remained in place. The isolated checkout passed Actionlint, Bun's frozen install, the full production build, Worker typecheck, and Wrangler dry run. The build used Node 24.22.3 and Bun 1.4.4. Initial JavaScript triggered a preferred-size warning and passed the configured regression ceiling. Only the workflow was committed. The generated Worker stamp was set to the new commit before deploying the existing top-level production configuration, which declares `ENVIRONMENT=production` and has no named production environment.

Wrangler published version `fbdf68a4-abfb-46d1-a6df-939189deec3a` and the registered triggers. Deployment `49a79cc9-b91f-4435-893e-865cf0eaf206` placed it at 100% traffic, with prior version `d567d5f1-2049-4545-b452-5199611d9497` retained. The authenticated dashboard returned HTTP 200 and confirmed the five-URL purge. All five edge URLs returned HTTP 200 with the expected media types. The homepage's script references and all three live image digests matched the build, and the live homepage rendered in Chrome. The additional `/api/status` probe still returned the pre-deploy degraded status and package build `a12171f7`; it did not report the generated Worker stamp. The deployment control plane and asset readbacks establish the production release. Read-only manual canary `46551779643` was admitted on the new caller revision.

Manual canary `46551779643` passed readiness, execution, finalization, cost rollup, and hosted artifact upload. The exact caller pinned `941069bc`. The actual runtime was Claude DeepSeek, with the base commit preserved. The canonical report recorded five completed Bash payloads and one eligible filtered result. It reported 22,308 original and 2,103 presented bytes and retained the unqualified `tail` attribution at 199 bytes. The hosted artifact matched the private Ubuntu runner report by SHA-256. The latest cron-triggered run still points to the previous caller revision.

## Verify a successful scheduled job and its coverage

GitHub scheduled run [46844005928](https://github.com/heymegabyte/bricklabor.com/actions/runs/46844005928)
succeeded on Ubuntu runner 01. It used caller `96a13248` and shared wrapper
`941069bc`. It published result commit `c46a29f4` with two loop ledger files.
The hosted receipt matched its retained runner copy with SHA-256
`7dd7bbe3384f96128690cbc630b491545a851588d0e684378a3d9e1785d194f5`.

Langfuse Cloud observation `933d1d4f95dc7694` matched provider usage and all
12 native completion classifications. The deployed classifier reported ten
exact and two unknown commands, with zero confirmed eligible commands and
no native RTK savings estimate. This proves scheduled execution, receipt
delivery, and Cloud correlation on the deployed caller. A scheduled eligible
interception and the newer caller rollout remain open.

An offline replay of the scheduled run with classifier `edce0528`
found shell syntax in all 12 retained completions. It classified all 12
as unknown and still confirmed zero eligible commands. The shared fleet
prompt now asks agents to run independently evaluated, eligible checks
as standalone commands. This applies to checks already needed for the
task. The archived GitHub and Langfuse counts remain the original counts.

The retained candidate was refreshed from production main `c46a29f4`
into local commit `e9d3e044d22cadd80d215e8c502ac830a9ea8e24`.
It preserves the scheduled loop ledger commit and pins `8e8b88f6`
in both caller fields. Actionlint, the frozen Bun install, all 15
Workerd tests, the production build, and the Wrangler dry run passed.
The retained worktree is clean. A read-only production D1 query still
reported 191 applied migrations, no provider webhook event table, and
no 0188 or 0189 reconciliation entry. The candidate remains unpublished.
