# Promote the GitLink RTK workflow caller

## Problem and evidence

GitLink main `c502e626d2a7c32db98587f365f1aa6eae4c6fb4` still calls the shared loop at `1b470770`. The completion contract in `710b94f1` has passed hosted canaries on ProjectSites and Brick Labor. Advancing both caller references makes the corrected completion logic available on GitLink's existing schedule.

A clean detached GitLink worktree installed its pnpm workspace and passed the Nx static production build. The generated homepage and the three required visual assets are present. Cloudflare lists the `gitlink` Pages project as the production frontend for `gitl.ink`. The Worker API owns the API route on the same domain.

## Outcome and ownership

Promote the two immutable references as one caller change. Preserve the existing runner selection, schedule, permissions, and runtime. The change owner validates the precise production candidate, publishes it through the repository and Cloudflare, and records independent edge and workflow evidence.

## Acceptance

- The exact-commit candidate passes workflow lint and the production frontend build. The existing Worker entry points pass dry-run bundling.
- Main is pushed and the verified frontend version is published to the existing Pages project. Cloudflare cache is purged for the required site URLs and the live site is verified.
- Confirm the configured workflow admits a read-only pin canary. Record real RTK coverage, actual route, hosted artifact result, and any remaining blocker. Confirm the scheduled event separately when it occurs.

## Delivered verification

GitLink main advanced to `1cdaaea1492ea37838d8ff1cc61801896d7308f6`. The only changed file is the caller workflow. Actionlint, the theme.tools boundary check, the exact-commit Nx static build, and Wrangler dry-run bundles for API, OG, and webhooks passed. The frontend deployed to the existing production Pages project as `d764458c-02b5-416c-b94a-0733745d6408`. The Worker configurations and code were unchanged. The Cloudflare dashboard recorded the five requested URL purges. All five live requests returned HTTP 200 with the expected media types. The homepage referenced the built scripts, and each of the three image responses matched the corresponding artifact by SHA-256.

Hosted manual canary `46453965650` validated the pin and recorded readiness. The initial execution timed out connecting to the local OpenClaw gateway. The wrapper retained the same base and result commit, emitted no compute receipt, and found no matching session or transcript for that attempt. The service remained active and a subsequent gateway RPC probe passed. On the single authorized retry, Claude DeepSeek completed in 75.09 seconds with exit 0 and unchanged Git. Its private receipt recorded 20 Bash payloads, one confirmed eligible and filtered, 11 exact, and eight unqualified. The adapter observed 62,686 raw and 58,748 presented bytes. The provider stream reported 114,080 input tokens, 1,422,720 cache-read input tokens, and 8,120 output tokens. Completion and cost-rollup steps passed. GitHub artifact storage quota blocked both uploads and Langfuse returned HTTP 503. This was a single run without a paired control.

The Mac's existing Wrangler OAuth login successfully listed the `gitlink` Pages project and its exact custom domain `gitl.ink`, independently of the failed Cloudflare connector query. Wrangler listed a newer production deployment `d7d8d229-01b4-4821-934f-a710ecc84671` with source `47233ea`, matching the current main baseline for the next caller pin. The OAuth report shows Pages write access but does not show cache-purge scope. The publication path can use the existing Pages login once cache purge is verified through an authorized route. No production mutation was made during this check.

The authenticated Cloudflare dashboard listed the exact `gitl.ink` zone under Megabyte Labs. The browser returned to another active tab before the zone caching panel could be verified, so the dashboard result establishes zone visibility only. Cache-purge authorization remains unverified. The dashboard check was read-only.

The authenticated GitLink zone now has a verified dashboard path to Caching → Configuration → Custom Purge. A tab-specific read opened the exact zone's dialog and confirmed it offers URL-level purge. The dialog was cancelled without submitting. This establishes the available dashboard control for the next production release. A successful purge must still be verified from the release action itself.

GitLink main advanced from `47233ea` to `f0035476f56dd42f73b61d9dbc8fabc2fd51a35f`. The two caller pins moved to `941069bcde0d497660f0d091275cc2567762f98e`. Cron and runtime inputs were preserved. The isolated checkout passed Actionlint, the theme.tools boundary verifier, the repository CI install mode, and `nx run web:build-static`. The build used local Node 26.13.1 and pnpm 12.18.0. Cloudflare Pages production deployment `4f76aa72-cdc3-4ab0-91bc-f49f392deb37` identifies the exact new source. The prior production deployment `d7d8d229-01b4-4821-934f-a710ecc84671` remains available for rollback.

The Cloudflare dashboard accepted the exact five-URL purge with HTTP 200 and displayed its success confirmation. The first dashboard request was aborted and the connector and broker API routes rejected authentication. The confirmed dashboard request completed the purge. Post-purge edge checks returned HTTP 200 and the expected media types for `/`, `/api/health`, `/og.png`, `/favicon.svg`, and `/apple-touch-icon.png`. Homepage script references and all three image digests matched the build. Chrome rendered the live GitLink homepage. Read-only manual verification run `46550296900` was admitted on the exact caller revision. The latest observed scheduled run still predates that caller revision.

Manual GitLink run `46550296900` finished successfully with the exact `f0035476` caller and `941069bc` wrapper. Readiness, execution, finalization, cost rollup, and artifact upload all passed. The requested DeepSeek lane used Claude DeepSeek and preserved the base commit. The canonical report recorded four completed Bash payloads, one eligible and filtered, with 6,236 original and 1,780 presented bytes. Its unqualified `tail` receipt retained the 44-byte attribution. The downloaded GitHub `run.json` matched the private runner copy by SHA-256. This verifies the new caller through the hosted manual trigger. The latest cron-triggered run still uses the previous caller revision.

## Verify the Codex command summary in production

GitLink main `1b81d40104fbb72e6ba497715af8d1f6aeb6e477` pins
`7e21c98530c611fa9d1bc5fcbf870853f1c43c33` in both caller fields. Actionlint,
the theme.tools boundary check, and the Nx static build passed. Pages
deployment `98d4908c-7739-41ee-9c7e-c2b549b1086f` published the exact source.
The dashboard confirmed the five-URL purge. All five URLs returned HTTP 200.
Live script references and the three image digests matched the build, and
Chrome rendered the live homepage. The build reported nonfatal style budgets.

Manual Codex run `46831800797` passed all workflow stages and preserved the
repository commit. The hosted summary and structured report agree on nine
completed commands: one explicitly filtered eligible command, one raw
eligible command, and seven exact-output commands. Langfuse Cloud observation
`96bd45ca3283d000` returned a single matching observation with HTTP 200
delivery. It matches the nine command classifications, the two native RTK
tracking invocations, the 4,252 estimated tokens saved, and the provider
counts of 361,314 input tokens including 330,880 cached, and 2,101 output.
GitHub's last scheduled event remains `46644453214`, whose artifact reports
missing agent completion evidence.

## Verify structured exit evidence in the live workflow

GitLink main `a3707acc8027d20d40ff73fb3f2bc5657e9da560` pins
`f5a8c025ba11d9ee9a33a18c0591124fe18787c1` in both caller fields. Actionlint,
the boundary check, and the production Nx build passed. Pages production
deployment `3c50e07d-f380-4ee3-91fe-ea89edc515f8` used the exact source.
Cloudflare confirmed the five-URL purge. All five URLs returned HTTP 200
with expected media types, frontend script references and image digests
matched the build, and Chrome rendered the homepage.

Manual Codex canary `46836754530` passed all stages on Ubuntu runner 03.
The JSON report preserved both observed and expected exit code 1 for the
no-match check. The summary displayed both values and reported success.
The hosted report SHA-256 matched the private runner copy. The native
transcript contained two exact invocations of that read-only command,
both exit 1 with empty output. Git HEAD was preserved.
Langfuse Cloud observation `b34fd4a247568329` matched all 12 command
classifications, 4,252 estimated tokens saved, and actual provider
usage. The last observed GitLink scheduled event remains `46644453214`.

## Roll out standalone eligible checks and verify the compound control

GitLink main `ba32bb9e1d764d8543559c5140b4e0e39648b8c5` pins
`8e8b88f600d186ffce13eeb59749ee4be1d059b7` in both workflow fields.
Actionlint, the theme.tools boundary check, and the Nx production build passed.
Pages deployment `b8365bc1-2c60-43a3-adfc-12e5385fa0a4` published the
exact commit to production. The dashboard accepted the five-URL purge.
All five paths returned HTTP 200 with the expected media types. The homepage
script reference and three live image assets matched the build.

Manual Codex run [46845885086](https://github.com/heymegabyte/gitl.ink/actions/runs/46845885086)
passed all stages on Ubuntu runner 03 and preserved HEAD. The private native
transcript recorded exactly one successful invocation for each of the three
standalone controls and the deliberate compound control. The hosted report
matched the runner receipt by SHA-256. Langfuse Cloud observation
`80125401e1e78a31` matched 13 completions, one explicit and one raw
eligible command, six exact commands, and five unknown commands. It also
matched provider usage and the five-token RTK estimate. The latest scheduled
run still predates this caller.

## Roll out adapter recovery guidance

GitLink main `6eb45bfbce97dbb599482f66535ab3bc5957f6a4` pins
`67ce5196` in both workflow fields. Actionlint, the boundary gate, and
the Nx production build passed. Pages deployment
`46f19ba2-5ff8-4f6f-b9c6-073d768ebc35` serves the production revision.
The first five-URL purge request was aborted. The dashboard accepted
the retry with HTTP 200. The five live checks passed after the purge,
and all three live images matched the build bytes.

Manual canary [46856433153](https://github.com/heymegabyte/gitl.ink/actions/runs/46856433153)
used the adapter recovery helper and issued no native RTK recall call.
The strict first comparison expected a terminal newline. The second
comparison recovered and verified all 23,391 hook bytes. The completion
gate correctly failed the run because its first comparison failed.
Hosted and runner receipts matched and Cloud observation
`3399b6628efb2ef4` matched the five hook counters.

Follow-up [46857157948](https://github.com/heymegabyte/gitl.ink/actions/runs/46857157948)
passed all GitHub stages on Ubuntu runner 03 and preserved HEAD.
The native transcript showed one literal search and two adapter recovery
calls, with zero native recall calls. The recovered SHA-256 matched an
independent reconstruction of all 250 lines at the Claude hook boundary.
The result was 23,391 bytes. Hosted and runner artifact digests matched.
Langfuse Cloud observation `392c86e8f6b947ea` matched 19 completed
payloads, one confirmed eligible command, and all hook byte counters.
This was a manual dispatch. The latest scheduled event still predates
the new caller.

## Deploy the checkpoint-aware wrapper

GitLink main `d3fa81e7758e1518069baeb499e798eabda6c8e6` pins
`f9c199477bb357717d3d0ebf5f24c848019072ef` in the two existing workflow
fields. Actionlint, the Theme Tools boundary check, the Nx static
production build and dry-run bundling of the three existing Workers
passed. The npm install path failed to resolve an older transitive
shared-utils version. The pnpm workspace install succeeded, and no
dependency files changed. The build emitted nonfatal style-budget warnings.

Production Pages deployment `c378a2b5-b6f9-4eed-a854-8958fa79f289`
identifies the GitLink source commit. Cloudflare's dashboard accepted
the five-URL purge retry with HTTP 200. A Chrome reload rendered the
homepage. Independent HTTP checks returned 200 for the homepage,
health URL and three images. The homepage script references and all
three image hashes matched the build.

The read-only [manual RTK canary](https://github.com/heymegabyte/gitl.ink/actions/runs/46908043433)
was admitted on the new commit. The recurring schedule was preserved.

The first canary completed successfully on Ubuntu runner 03. A readback
during execution observed `completionState: in_progress`; the uploaded
artifact recorded `complete`, five checks, and an unchanged base commit.
The uploaded report and retained runner copy matched SHA-256
`d521d5968f24663bd2e613411bb14a195ca601c0cf9c46c7e9fb0d860878bda9`.
Langfuse US Cloud observation `48a9697db8dee316` matched all six native
hook counters. None of the 28 Bash callbacks was classified eligible.
The standalone search omitted the required literal `--` separator.
A [follow-up run](https://github.com/heymegabyte/gitl.ink/actions/runs/46909280589)
specified the supported command exactly.

The follow-up completed successfully on Ubuntu runner 01 in 1m35s.
The completion report reached `complete`, contained four checks, and
preserved HEAD. The uploaded artifact and runner copy matched SHA-256
`2981fb5a028ac0aaba681bcfa3e0755984f19a110c91056711fe3836922f8eb2`.
One of ten Bash callbacks was eligible and filtered. Totals were 50,656
raw and 17,136 presented bytes. The 35,142-byte retained search artifact
contained all 250 marker lines and matched the native persisted payload
byte for byte. Its SHA-256 was
`2d6e758cba600923097162684d0f98bf7857771bf2effadb396ff2bdc34c49f3`.
Langfuse US Cloud observation `a4ccb09d53e27e98` matched all six counters.
This was a manual workflow dispatch. No recurring run on the new pin
was available at readback.
