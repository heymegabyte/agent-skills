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
