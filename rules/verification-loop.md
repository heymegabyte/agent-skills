---
name: "verification-loop"
priority: 1
pack: "core"
triggers: []
paths:
  - "*"
last_reviewed: 2026-12-21
superseded_by: null
---

# Verification Loop

Verify every acceptance criterion on the surface where the change ships. Keep evidence tied to the exact revision and report any unsupported claim as unresolved.

## During development

- Use focused checks to guide the next edit. Fix what they reveal, then return to the highest-value work in scope.
- Before widening the run, identify a credible risk, an observed failure or an explicit requirement. Batch expensive checks at integration when allowed.
- Stop optional testing when another result would not change what you build, fix or release. Keep all required checks and requested audits.

## TDD and coverage

- Map the OpenSpec change to roles, controls, routes, state transitions, failures and durable outcomes. Keep `e2e/FEATURES.md` and `e2e/COVERAGE.yml` current.
- Reproduce the bug or missing behavior with a failing test first. Add Playwright journeys for UI changes and direct contract checks for APIs, jobs and libraries.
- Cover every action, field, link, modal, shortcut, endpoint, loading, empty and error state. Check permissions, retries, persistence and recovery.
- For ledger projects, the source checkout includes `reference/requirement-ledger.md`. Check `bin/req.mjs` for current CLI behavior. Coverage links still need passing results.
- Apply the coverage, mutation and missing-test gates in [[complete-saas-before-first-review]]. Reconcile expected and actual test IDs, shards and exit statuses.
- For a changed verifier, inject a local negative control for each failure mode, including wrong revision, false assertion, missing report, insufficient coverage, runner failure and failed cleanup.
- For full-suite claims, reject unexpected zero tests, focused runs, missing required cases or stale reports. Record flakes even when a retry passes.

## Deploy and production verification

- Follow [[production-delivery-closure]] for every deployed change, including internal services. Reconcile generated outputs, build and verify the exact final tree.
- Secure the per-app release lease before pushing a candidate. Hold it through verification or recovery. Confirm authority, provenance, recovery plan and credentials.
- Commit the tested tree, push normally to `origin/main`, publish the same artifact through the approved rail and purge affected CDN entries. Verify the revision actually serving traffic.
- Run production checks fresh. Preserve the application, release, environment, timestamps, commands, assertion results, redacted artifacts and outstanding failures.
- Keep GitHub Actions disabled by default. Run routine checks independently under [[github-actions-manual-only]]. Crons are for monitoring only.

### Authentication and container builds

- For Wrangler, verify the selected identity and intended account with `wrangler whoami` and a scoped read. Resolve approved credentials privately. Never log secret values.
- For automation use scoped `CLOUDFLARE_API_TOKEN` and the intended `CLOUDFLARE_ACCOUNT_ID`. If authorization fails, repair the approved session or report the exact blocker.
- For Dockerfile-based Cloudflare Containers, verify the configured Docker-compatible engine. Bound startup and readiness probes with a deadline.
- If unavailable, use an approved builder or verified prebuilt image where supported. Ordinary Durable Objects alone do not require a local image build.

### Production isolation

- Use a synthetic production tenant with ordinary authorization. Separate accounts, contexts and data by release, role, browser, shard and worker.
- Use sandbox payment providers and controlled message destinations. Never charge customers, send live test messages to users or rewind shared data.
- Keep fault injection and mutation testing local. Verify scoped cleanup and expiry after interruptions. Disclose which integrations were simulated.

## Post-deploy smoke test

Record project-specific routes and expected results in `docs/smoke-test.md`. Check every changed surface and the critical journey after each promotion.

1. **Entry and assets.** Fetch `/`, `/og.png`, `/favicon.svg` and `/apple-touch-icon.png` for sites. Assert exact status, media type, content identity and permitted redirects. Confirm the homepage paints and navigation works.
2. **Known and unknown routes.** Assert a real page returns 200 and an unknown page returns HTTP 404 with a working Home link. Share route definitions with the build-time link validator. Reject a 200 fallback shell.
3. **PWA.** Wait with a deadline for activation and page control. Test a cached route and uncached navigation offline. Verify the branded fallback, cache invalidation and reconnection.
4. **Recovery.** Test a throwing child and recovery action locally. In production verify normal rendering, safe retry paths, existing sessions, retained assets and queued operations.
5. **Service health.** Require `/api/health` to return 200, the expected structured readiness body and release identity. Check the API's JSON 404, security headers and changed endpoints. For non-HTTP workers inspect an attributable synthetic event and its durable outcome.
6. **Conversion.** Start at the homepage and navigate by clicks and keyboard. Verify the primary flow and resulting state. For donations check campaign data, amount selection and payment field readiness within the approved test boundary.

### Console-error gate

- Capture console messages, uncaught exceptions, CSP and Trusted Types violations, network failures and unexpected HTTP errors from before navigation through completion.
- Check HSTS and CSP on the appropriate responses. Resolve unexpected errors, blocked resources, autoplay failures, third-party failures and deprecation warnings. Scope any expected 404 to its explicit test.

### Browser and visual verification

- Exercise six breakpoints, keyboard and touch. Record actual browser names and versions. Use real Chrome for routine releases and Chromium, Firefox and WebKit for final handoff or compatibility risk.
- Parallelize independent journeys within provider, CPU and tenant limits. Keep dependent actions ordered. Require one owner per change.
- Use role and accessible-name assertions alongside visible outcomes. Playwright planner, generator and healer agents may assist. Review generated edits and retain the original assertions.
- Capture screenshots and traces for changed states. Use deterministic fonts, data, viewport and motion for visual comparisons. Run independent AI visual review and preserve failures before updating any baseline.

### INP debugging

- Check field INP at the 75th percentile by device class against the 200 ms gate. Use lab traces to identify slow handlers, layout and paint costs.
- Feature-detect long animation frame support. Verify library support before attributing soft navigations. Keep diagnostic timings separate from field results.

### Gradual deploy verification and recovery

- Where supported, progress from 1% to 10% to 100%. Observe each partial stage for at least five minutes and require enough version-specific traffic to evaluate it.
- Stop promotion on failed checks, an error rate above 1% or an LCP regression above 20% against a comparable baseline. Apply stricter project thresholds.
- Distinguish application regression, verifier failure and external blocker. For severe regressions restore the last verified compatible release under the approved rollback policy.
- Check storage migrations, bindings and retained assets first. Preserve production data. If rollback is unsafe, contain the failure and fix forward.
- Verify the routed release, health and core flows again after recovery. Keep the failed candidate incomplete. Limit fix-forward attempts to three redeploys before reporting the blocker.

### Fresh-hostname DNS

- Compare the local resolver with authoritative and approved recursive answers. Negative DNS responses can remain cached until expiry.
- A bounded `curl --resolve` probe with the actual hostname and trusted address isolates edge behavior. Repeat via ordinary DNS and a real browser before closure.

## Repositories without a deployed surface

- For agent-skills run `npm run check:catalog`, `npm run lint` and applicable hook checks. Verify installed discovery and affected consumers. Publish packages only under the release procedure.
- For CLIs check unit tests, integrations, real invocations, streams and exit codes. For libraries run the supported runtime matrix and test the actual candidate in downstream consumers.

## Verification before completion

- Apply the [Superpowers verification discipline](https://github.com/obra/superpowers/blob/main/skills/verification-before-completion/SKILL.md) (MIT, Jesse Vincent). Run each proving command, read fresh output and check the exit status.
- Reconcile the actual diff, artifacts and each acceptance criterion independently. A build, screenshot, coverage percentage or delegated report alone cannot establish completion.
- At 60% context, checkpoint the active change, verified results and pending work in `progress.md` before handoff. Follow [[prompt-as-training-signal]] for durable lessons.
