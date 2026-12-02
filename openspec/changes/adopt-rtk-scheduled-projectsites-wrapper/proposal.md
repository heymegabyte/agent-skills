# Adopt the verified RTK wrapper on the projectsites.dev schedule

The scheduled caller is still at `1d1176cd` and invokes shared revision `91a0402b`. Its last scheduled pilot, `46386409809`, failed the completion gate and recorded no eligible commands. The updated wrapper has independently verified completion and eligibility receipts.

A clean clone of the caller accepted a two-field change to shared revision `a0170276`. Actionlint and Git whitespace validation passed. The schedule, permissions, runner labels, runtime defaults, and dispatch inputs stayed the same. Independent lockfile installs for both the Worker and packages/shared resolved the source imports. Wrangler emitted the Worker bundle but could not complete production dry-run without an available Docker CLI and daemon. No app, schedule, or DNS changes were published.

The current live edge serves HTML at the root, JSON at the health endpoint, and PNG at the Apple touch icon. Both `/og.png` and `/favicon.svg` return the same JSON metadata fields instead of image bytes. The project rollout requires a successful production build with containers and correct live asset responses. Repair these deployment prerequisites in the owning site scope. Then update both pins together, use the established production publication and purge path, and verify all five URLs and a normal scheduled run. Confirm eligible-count accuracy and required report completion. Preserve the present schedule and runner credentials.

The Worker source maps extension-bearing apex requests to `marketing${path}` in the production `SITES_BUCKET`, backed by `project-sites-production`. Its missing-object branch returns HTTP 200 with exactly the four metadata fields observed on both asset URLs. This identifies `marketing/og.png` and `marketing/favicon.svg` as the keys to verify in the approved R2 inventory, rather than treating an HTTP 200 as a healthy asset. The repository contains `apps/project-sites/frontend/public/og-image.png` and `public/favicon.svg`; their intended use and publication path require confirmation against the site's asset manifest before a production write.

The Ubuntu host has Docker 29.9.3, but its root filesystem was at 96% with 7.9 GiB available. A production container build was not started there. The hosted control-plane suite passed in `46412797680` after adjustment of the offline deadline fixture. The disposable clone was removed after confirming its sole source change was the two pin fields documented above.

Direct R2 verification reached an access boundary. The Cloudflare connector returned authentication error 10000 on the bucket inventory query. Ubuntu Wrangler had no ambient token. The existing broker supplied a token, but Wrangler rejected both read-only object requests with a permission error and retrieved no bytes. This does not establish whether either object exists. The caller repository has Cloudflare secret names configured in GitHub Actions, but their scopes are unverified. Its existing container deployment workflow is enabled and the three latest recorded runs all failed. No credential was copied, no deployment was dispatched, and no objects were written.

The historical pilot still has zero uploaded artifacts. The job record shows separate failures in execution and artifact upload, and the upload log explicitly reports a storage quota rejection. The repository listed 10,328 artifacts at audit time. A partial read of 7,100 returned entries totaled 2.18 GB. The first page contained nine fleet receipts totaling about 51 KB and 91 other artifacts totaling about 25 MB. This partial inventory is not the GitHub billing ledger and cannot establish the current quota or the benefit of deleting a particular artifact. Before the next pilot, the artifact owner should verify organization storage and approved retention. Keep the private Ubuntu receipt and the Actions summary as independent evidence. No artifacts were deleted.

The production Worker dry build now passes locally from clean caller commit `1d1176cd`. Legion had ample storage and a running Docker daemon, but its locked install stopped on an npm mirror HTTP 401 for `@theme.tools/workflows`. On the Mac, the two locked installs passed. Selecting Colima by context name still left Wrangler unable to launch Docker. Supplying Colima's socket in `DOCKER_HOST` for that invocation gave Wrangler 4.63.0 a working Docker connection. The exact production dry run exited zero and emitted a 19,197,035-byte Worker bundle with no upload. Both temporary workspaces were removed. The project runtime and default Docker context were unchanged. HTTP readback still identified two image paths returning JSON, and direct R2 authorization remains unresolved.

The macOS credential broker returned an existing Cloudflare token. Both remote Wrangler reads for `project-sites-production/marketing/og.png` and `project-sites-production/marketing/favicon.svg` failed authentication and produced zero bytes. The production object state remains unverified. No object or deployment was modified.

A read-only GitHub inventory on 2026-11-30 at 12:48 UTC found 10,328 listed artifacts. The newest listed upload was on November 1. The 928 oldest listed artifacts included 20 scheduled to expire within 24 hours (3,363,760 bytes), 166 within three days (50,410,574 bytes), and 928 within seven days (248,085,203 bytes). These are expiry estimates for the sampled artifacts. The billing endpoint required a scope absent from the existing credential, so storage headroom and the date when uploads can resume remain unverified. The historical pilot still lists zero artifacts.

The three preceding scheduled runs (`46330030569`, `46295734875`, and `46250079382`) all failed both the OpenClaw execution step and the canonical upload step. GitHub reported artifact storage quota exhaustion for each upload and listed zero artifacts for each run. The successful runs `46376999555` and `46373055980` were manual dispatches that verified job readiness and gateway counters respectively. The readiness run skipped normal finalization, and neither manual run uploaded a receipt. Scheduled execution and hosted receipt delivery remain separate verification gaps.

The existing macOS Wrangler OAuth session provided a separate authorized read path. With broker-token overrides removed for the probe, Wrangler reported both production R2 marketing keys, `og.png` and `favicon.svg`, as nonexistent instead of returning an authentication error. The same existing session read 10 bricklabor.com Worker deployments, 10 GitLink API deployments, and nine GitLink webhooks deployments. These readbacks supersede the earlier access diagnosis for these queries. The missing ProjectSites objects still need verified source assets, and deployment and purge permissions have not been tested with writes.

Asset provenance at ProjectSites revision `1d1176cd` identifies two concrete candidates. The checked-in frontend `og-image.png` matches the live `/og-image.png` response byte for byte (235,465 bytes, SHA-256 `b74210c3b5e6fea11c4ca347768dc61ce1d26539b7ef0b9e3c3ca4d05236f493`). The live home page declares the JPEG counterpart as its social image. The checked-in root `public/favicon.svg` is a valid 241-byte SVG (SHA-256 `7a5dece69cfae22c42eedcb7689034f2932cdbd8b8b993c4988b2e2eb86df2c2`). Live home markup currently declares ICO and PNG icons, so the root SVG has repository provenance and no live equivalence claim. No R2 objects or site configuration changed during this check.

A scoped cache-purge preflight using the existing macOS broker token reached the correct ProjectSites zone and targeted a single unused canary URL. Cloudflare rejected the purge with HTTP 401 and error 10000. The separate Wrangler OAuth session reports Worker write access but does not list cache purge. The prepared two-line caller pin change to `20c1c145` passed Actionlint and whitespace validation in the isolated local clone. The production workflow, Worker, and assets remain unchanged pending usable purge access.

The signed-in Cloudflare dashboard accepted a single-URL purge preflight. ProjectSites main advanced to `672687d884` with the two matching pins set to `20c1c145`. The production dry build passed with locked installs and the Colima socket. The application lockfile required `npm ci --legacy-peer-deps --workspaces=false`. The live Wrangler deploy uploaded the Worker and container and updated the container application. The Cloudflare deployment list confirmed version `26dea6d2-816c-45e3-bb5b-a9e5068ddc70` at 100% traffic. Wrangler nevertheless exited 1 while reconciling routes with Cloudflare error 10022. The checked-in wildcard route documents intentional custom-hostname support, so it was preserved. Route reconciliation and customer-hostname verification remain open.

Wrangler OAuth restored the two missing production R2 objects from the checked-in sources. The signed-in dashboard accepted a URL-specific purge of the home page, health route, and three required image URLs. All five returned HTTP 200 with their expected media types afterward. The live PNG and SVG matched their checked-in source hashes byte for byte. The schedule and configured runtime were preserved. A new scheduled run and hosted RTK artifact still need verification.

Hosted manual canary `46435132714` ran ProjectSites main `672687d884` with the shared pin `20c1c145`. Readiness, report finalization, and cost summary all succeeded. The retained runner record confirmed Claude DeepSeek runtime exit 0, unchanged Git commit and zero changed files. The completion-evidence gate failed. The canonical runner receipt recorded 42 Bash payloads, 35 exact, one native persisted and six unqualified, with zero confirmed eligible commands. GitHub's upload step failed with artifact storage quota exhaustion and listed zero artifacts. This verifies hosted execution and receipt collection on the new pin while leaving hosted filtering, successful completion, artifact upload, and the scheduled event itself open.

Readback of the Claude transcript correlated to canary `46435132714` found 43 Bash tool requests and no command matching the requested ProjectSites import search. One Bash command mentioned the completion report filename and used write syntax, but its input contained neither the required absolute report path nor the `AI_FLEET_REPORT` variable. The expected report file was absent. The transcript therefore explains why the run did not qualify the requested search or satisfy the completion-evidence gate. The audit emitted only tool counts and boolean observations from the private transcript.

The shared fleet prompt now directs the model to the exact absolute completion-report path or `AI_FLEET_REPORT` and asks it to verify that file before replying. The runner's completion gate remains authoritative. The existing integration fixture verifies the instruction appears in the real emitted prompt. ProjectSites remains on the earlier shared pin until the prompt update is qualified and promoted.

Revision `710b94f1` passed hosted control-plane and skills checks (`46436666541`, `46436666749`). A live run of that shared revision through production OpenCode against a disposable local origin (`rtk-canary--rtk-completion-path-d881c550-local-1796048087406858973-1-190691`) wrote the completion report at the expected path, produced the terminal summary, and preserved the Git commit. The run collected 13 Bash receipts with zero missing and one filtered eligible result. This validates the revised prompt through the full wrapper in the fixture. ProjectSites still uses `20c1c145`, and GitHub reports its workflow active with Actions enabled.

ProjectSites main advanced to `0447659ce8` with the two pins set to `710b94f1`, preserving the schedule and runtime defaults. Actionlint, whitespace validation, and the production dry build passed. The live deploy updated the container and Cloudflare readback showed Worker version `ec507ff0-526a-47b1-abd4-57f193ee2751` serving 100% of traffic. Wrangler again exited 1 on wildcard route reconciliation with error 10022. The dashboard accepted the five-URL cache purge and all five apex endpoints returned HTTP 200 with expected media types. Hosted manual canary `46437860605` was dispatched on the new caller revision to verify the revised completion prompt.

Hosted ProjectSites canary `46437860605` completed the OpenClaw execution and finalization steps on shared revision `710b94f1`. Its canonical runner record reports success, actual Claude DeepSeek runtime exit 0, an accepted completion report, and unchanged Git commit with zero changed files. The transcript confirms one call to the exact requested ripgrep command. The canonical receipt recorded ten completed Bash payloads with one filtered persisted result, four exact, and five unqualified. Aggregate output was 62,148 raw bytes and 23,067 presented bytes. The only failed GitHub step was artifact upload due to storage quota, and the run lists zero artifacts. This qualifies hosted filtering and completion on manual dispatch. Scheduled-event verification and GitHub artifact delivery remain open.

GitHub check-run annotations exposed a separate Actions billing gate. The most recent ProjectSites scheduled maintenance run `46408536957` never started its job because GitHub reported failed recent payments or an insufficient spending limit. Nine jobs across five push workflows for `0447659ce8` carry the same annotation. The manually dispatched self-hosted fleet canary did execute and separately failed artifact upload due to storage quota. These annotations establish a job-start blocker for the affected jobs. The absence of a newer Run the Loop scheduled event remains unexplained.

A scheduler readback at 18:58 UTC confirmed that ProjectSites, Brick Labor and GitLink all use default branch `main`, have active Run the Loop workflows, retain the existing `2,17,32,47 * * * *` schedule, and carry `710b94f1` in both immutable pin fields. GitHub still listed no post-promotion scheduled dispatch. Megabyte Space and DeskLink also showed no new scheduled dispatch beyond their earlier November 30 runs. All three user-scoped Ubuntu runner units were active, and runner 03 logged the promoted ProjectSites and GitLink manual jobs. The missing scheduled event is therefore upstream of any observed runner job for the promoted pins. The earlier artifact quota remains a separate manual-run result. No workflow, schedule, or runner state was changed.

The coverage doctor now accepts `--cache --runtime-pid` to compare an explicitly selected Linux process's PATH resolution with the pinned RTK executable. It emits a state without exporting PATH or unrelated environment values. Live readback passed against the current main process of each of the three Ubuntu runner units. All resolved the same archive-verified RTK OSS 1.2.1 binary. The regression covers matching and drifted binaries and a relative PATH. This establishes the runner service environment, while the missing scheduled dispatch still requires a separate job-level receipt.

ProjectSites main advanced from `0447659ce8` to `6e82c9ec5954bb79f9f9830a26366ec42ec7b7b3`. Only the two caller fields changed to `941069bcde0d497660f0d091275cc2567762f98e`. Independent Worker and shared package lockfile installs passed with Node 22.23.5, and the Colima-backed production Wrangler dry run and Actionlint succeeded. Production deployment `22f46b4d-c14e-48f3-afe0-df532972bafd` placed Worker version `e410d56d-76e1-4de0-a76f-b6b6a4b62ae3` at 100% traffic, with prior version `ec507ff0-526a-47b1-abd4-57f193ee2751` retained. Wrangler updated the existing container application and then exited 1 on the previously observed wildcard route reconciliation error 10022. No route definitions or R2 objects were edited for this pin update.

The authenticated dashboard confirmed the five-URL purge with HTTP 200. All five required apex endpoints returned HTTP 200 with their expected types. The live OG PNG and favicon matched repository source bytes, and the live homepage rendered in Chrome. Read-only hosted canary `46552545746` was admitted against the new caller revision.

Manual ProjectSites canary `46552545746` passed readiness, execution, finalization, cost rollup, and hosted artifact upload. It ran `941069bc` through Claude DeepSeek with the base commit preserved. The canonical report recorded 13 Bash events, 12 completed payloads, one native failure with unavailable numeric status, and one eligible filtered result. It retained one `tail` attribution at 101 bytes and reported 33,746 original and 25,696 presented bytes. The hosted artifact matched the retained Ubuntu report by SHA-256. All three promoted callers now have verified manual artifacts on the new wrapper. ProjectSites' latest cron-triggered event still predates the new pin.

## Verify the Codex command summary in production

ProjectSites main `8fa1c3457cad871ab0b57b54c2ad91679f4abe32` pins
`7e21c98530c611fa9d1bc5fcbf870853f1c43c33` in both caller fields. Actionlint,
both locked installs, and the Colima-backed production Wrangler dry run passed.
Cloudflare deployment `d9435848-7100-4c87-8833-e478ca7892f4` placed version
`7e9b677b-046e-49eb-bbf3-857d62064f3b` at 100% traffic. Wrangler reported the
existing wildcard route reconciliation error 10022 after publishing the
Worker and updating the existing container. The authenticated dashboard
confirmed the five-URL purge. All five edge URLs returned HTTP 200 with the
expected types, and headless Chrome rendered the homepage heading.

Manual Codex run `46832711556` passed all workflow stages and preserved Git
HEAD. The summary and structured report agree on 11 completions. One eligible
command used explicit RTK, one eligible command ran raw, seven were exact
output, and two had unknown classification. Langfuse Cloud accepted one
matching observation, `c9d073a14591b726`, with 4,252 estimated tokens saved.
Actual provider usage matched at 447,963 input tokens including 411,904
cached, and 2,500 output. The last Run the Loop scheduled event remains
`46625729719`. Other ProjectSites workflows received scheduled events afterward.

## Verify structured exit evidence in the live workflow

ProjectSites main `a356d7652bcd7ba3a2fec6d9a466758c1f53a9a9` pins
`f5a8c025ba11d9ee9a33a18c0591124fe18787c1` in both caller fields.
Actionlint, both locked installs, and the production Wrangler dry run
passed. Deployment `cc85e5ca-dfdc-4d56-8066-d2eb019f0b7e` put version
`2f131ff3-c725-4d5d-86a3-e12aa5d2ed93` at 100% traffic. Wrangler's
existing wildcard route reconciliation error remains. The dashboard
confirmed the five-URL purge, all five edge checks passed, and Chrome
rendered the production homepage.

Manual Codex canary `46837601096` passed all stages on Ubuntu runner 02
and preserved the commit. The no-match command ran exactly once in the
native transcript and returned exit 1 with empty output. JSON and
Markdown preserve the observed and expected values. The hosted report
digest matched its private runner copy. Langfuse Cloud observation
`300917483b0e8b08` matched all 13 command classifications, 4,252 estimated
tokens saved, and actual provider usage. The last observed scheduled
event remains `46625729719`.

## Scheduled dispatch resumed

GitHub scheduled run `46838513425` used caller `a356d7652` and wrapper
`f5a8c025`. Native Codex exited 0 and returned an accepted reply on its
first attempt. The hosted artifact matched the retained runner report.
Its 18 structured checks included a failed exact-recall comparison.
Raw output was 22,566 bytes versus 21,892 recalled bytes, and a middle
marker was missing. The wrapper reported failure and held the local
result `a03eedbe`. Remote main stayed at the caller revision.

Langfuse Cloud observation `37864c7eae9e166b` matched the structured
report. Native RTK estimated 39,344 tokens saved across ten tracked
invocations. The standalone classifier recorded 19 completions, with
15 exact, one failed, three unknown and zero eligible. These counters
measure different boundaries. This run verifies scheduled execution,
failure gating and telemetry delivery. A successful scheduled RTK
completion with verified eligible command coverage is still required.

## Verify exact-output bypass through the production caller

ProjectSites main `eb725848673093fa894d5257c84b82f1c18005e4` pins
`9fb9a570d6a7879d2fda86ba8a2728409ed0c814` in both workflow fields.
Actionlint, both locked dependency installs, and the production Wrangler
dry run passed. Cloudflare deployment `668ceb88-ad0b-4161-8179-65855c3d6068`
serves Worker version `5ed44586-391e-4716-8314-25784bce1bdc` at 100%.
Wrangler reported the existing wildcard route error 10022 after the
upload. The container API normalized the instance type from `standard`
to its alias `standard-1`. The signed-in dashboard accepted the five-URL
purge with HTTP 200. After the purge, all five apex URLs returned HTTP
200 and the expected content types.

Manual run [46843152940](https://github.com/heymegabyte/projectsites.dev/actions/runs/46843152940)
passed all stages on Ubuntu runner 03. Raw ripgrep and explicit RTK bypass
both returned 250 lines and 29,905 bytes with the line 126 marker beyond
column 80. The exact comparison passed and the base and result commits
matched. Hosted and retained runner receipts shared SHA-256
`b7340c5e8ffde1dfa31a7347c044bccccf86a2c3264de92ecca8c465241325ff`.
Langfuse Cloud observation `9411c009438b1c71` matched the collector,
provider usage, five estimated RTK tokens saved, and all 11 native
command classifications. One command used explicit eligible RTK,
one ran raw while eligible, seven required exact output, and two were
unknown. The latest scheduled run still predates the new caller pin.

Review of the retained native Codex transcript confirmed both exact-output
files had 29,905 bytes. The successful tool result independently recorded
exit zero for direct ripgrep, bypass, comparison, both marker checks, and
fixture cleanup. The transcript also shows one earlier tool request was
rejected before process creation. It created no shell completion. The
11-command receipt describes completed native shell items and its zero
failed-or-declined value does not describe attempts rejected before launch.

## Roll out standalone eligible checks

ProjectSites main `b350af4cbda1a655838ab80a720a9a4541f087e4` pins
`8e8b88f600d186ffce13eeb59749ee4be1d059b7` in both workflow fields.
Actionlint, both locked installs, and the production dry run passed.
Deployment `9994eae0-1c29-4cc5-817d-3ac2117d9f4c` serves Worker
`c577069e-684e-428a-9b5d-3a5f29130e52` at 100% traffic. Wrangler
reported the existing wildcard route error after upload. The dashboard
confirmed the five-URL purge. All five paths returned HTTP 200 with
expected media types, and all three image digests matched source.

Manual run [46847594041](https://github.com/heymegabyte/projectsites.dev/actions/runs/46847594041)
passed on Ubuntu runner 01 and preserved HEAD. The native transcript
showed one invocation of each of the four independent controls. The
no-match control returned empty output and the report preserved observed
and expected exit code 1. Hosted and runner receipt digests matched.
Langfuse Cloud observation `5a9e1916b4620fab` matched provider usage
and all 29 classifications, including one explicit eligible and one raw
eligible command. The latest scheduled run still predates this pin.

## Roll out the adapter recovery prompt

ProjectSites main `951d315aa` pins `67ce5196` in both workflow fields.
Actionlint, both locked installs, and the production dry run passed.
Cloudflare deployment `733600fc-d498-4a8d-b48e-b15c46d802ca` serves Worker
`0778e910-54fd-42e4-984b-fac67c18a137` at 100%. Wrangler reported the
existing wildcard-route error after upload. Cloudflare confirmed the
five-URL purge with HTTP 200. All five live URLs returned HTTP 200 with
their expected media types. The three live image files matched source.

Manual Claude DeepSeek run [46858018036](https://github.com/heymegabyte/projectsites.dev/actions/runs/46858018036)
passed all stages on Ubuntu runner 02 and preserved HEAD. The retained
native transcript had one literal search, one adapter recovery call, and
zero native recall calls. The 23,391-byte private artifact matched an
independent reconstruction. Hosted and private runner receipts matched
SHA-256 `3085bab2e0f70e17221d69ec4dacbbe38947999c63fbb52c0cb3ee33e743100e`.
Langfuse Cloud observation `360fe924042be2fd` matched 25 completed Bash
payloads, one filtered eligible command, and the hook byte counters.
This qualifies the manual trigger. The latest scheduled run still
predates the recovery prompt pin.

## Deploy the checkpoint-aware wrapper

ProjectSites main `50dd114c8af1a10691e411cb7c7780f670f3e415` selects
`f9c199477bb357717d3d0ebf5f24c848019072ef` in both caller fields.
Actionlint passed. The isolated checkout passed locked Worker,
frontend and shared-package installs with the existing legacy peer
resolution and a Colima-backed production dry run. No lock, runtime
or routing files were changed.

Wrangler uploaded version `2198061d-e4fa-43f8-a4e9-03693bdf4966` and
activated it at 100% in deployment `7aa005a4-9f60-49ea-bbd9-8b78fa25d3b9`.
The versions commands avoided rewriting the wildcard routes. The
dashboard returned HTTP 200 for the five-URL purge. Chrome rendered the
production homepage, all five edge responses had the expected HTTP
200 and media types, and the three images matched checked-in bytes.
The previous Worker version `0778e910-54fd-42e4-984b-fac67c18a137`
remains the rollback baseline.

A [read-only manual canary](https://github.com/heymegabyte/projectsites.dev/actions/runs/46911246565)
was admitted on the exact new caller. The recurring schedule was preserved.

The manual canary completed on `ubuntu-proxmox-primary-01` in 1m49s.
The report passed five checks with identical base and result commits.
The hosted and runner copies of `run.json` matched. The only eligible
Bash search recovered all 250 marker lines, byte-identical to Claude's
41,892-byte persisted output (SHA-256
`117023150520dfd7237596e9f6a332701fc9f3d96b195b9b06cb52c66e07bb84`).
Across 13 Bash callbacks, 52,734 raw bytes became 12,669 presented bytes.
US Langfuse Cloud observation `fb31b7eeafcbf5fc` matched all six
recorded counters. The first recurring run on the new pin is pending.
