---
description: Use /ship to implement one authorized change, test it, publish the approved revision and verify the user outcome.
argument-hint: "<intent, optionally on a named domain>"
---

# /ship

Deliver one change from baseline to production evidence. Use `/deploy` for an existing revision and `/run-the-loop` for coordinated changes.

## Resolve and inspect

- Run `node .claude/control-plane/ccctl.mjs plan [domain] "<intent>" --files <a,b>`. Omit the domain for the current repository and omit unknown file arguments. Use the installed control-plane entry point if the repository has no copy.
- Read the JSON envelope, target, risk lane and cache plan. Confirm ownership, environment, Worker, repository, build scripts, health path and production URL against current configuration. Resolve conflicting evidence before writing.
- Inspect the current user journey and record the visible failure or missing behavior. Locate the responsible code and tests. Use independent reads in parallel where useful.

## Implement and test

- Add a failing regression first for behavior changes. Implement the requested outcome and preserve accessibility, responsive layout and surrounding conventions. Keep unrelated changes out of the release.
- Reclassify with the actual changed paths. Treat the lane as minimum coverage. Project release gates still apply.

| Lane | Evidence |
| --- | --- |
| FAST | Targeted type and unit checks with a rendered comparison for copy, styles or assets |
| NORMAL | Changed-module tests and route-level browser journeys across breakpoints |
| HIGH | Full checks, Worker runtime and regression tests, data safeguards and verified recovery plan |

Escalate uncertain changes. For website releases exercise all six required widths. Use isolated synthetic records tagged by run ID. Prevent real charges, external messages and production data rewinds.

## Deploy exactly once

- Follow `/deploy` for release ownership. Acquire the release lock before publication. Capture the prior versions, traffic allocation, migration state and rollback limits.
- Use the approved ProjectSites.dev or Cloudflare integration. For REST inject the scoped `CLOUDFLARE_API_TOKEN` securely. Stop on insufficient permissions. Keep secrets out of command lines and evidence.
- Inspect `target.deployCmd` and its dependencies. Publish the verified revision through the configured build pipeline or the authorized direct deploy command. Never race a running build or trigger a second deployment for the same push.
- Verify that the provider reports the intended deployment, revision and traffic allocation. A preview or pending DNS result means production remains unverified.

## Invalidate changed content

Run `ccctl invalidation-plan --files <a,b>` using the actual changed paths. Confirm generated URLs, cache keys and variants against build output. Purge changed public pages and stable asset URLs. Verify the shell references new content hashes. Check service worker activation and offline behavior when the cache version changes.

## Verify the user outcome

- Set the canonical HTTPS page and expected revision from the release record. For the HTML and JSON health contract in `/deploy`, run the installed control-plane CLI with a public marker present in server-rendered HTML.

```bash
ccctl verify "$RELEASE_URL" --revision "$RELEASE_REVISION" --asset /api/health --contains "$EXPECTED_TEXT"
```

- Omit `--contains` for browser-rendered text and assert it in the browser. Use a project-specific equivalent when the response schema differs. Require a negative control with a wrong revision.
- Start from the homepage in Cloudflare Browser Run, Browserbase or the configured Playwright environment. Exercise the changed workflow, validate the data source and compare before and after. Check security headers, console, failed requests and unexpected HTTP responses.
- Match the running release independently to the intended commit. Keep screenshots and checks free of credentials and personal data.

## Recover and clean up

- On a release regression, halt rollout, check compatibility with live data, restore the prior authorized allocation and repeat cache and browser checks. Escalate incompatible migrations to the recorded recovery procedure.
- In all outcomes remove only fixtures belonging to this run, close task-owned browser sessions and release the lock after reconciling the provider state.

## Report

- **Shipped** — user outcome or remaining blocker.
- **Production** — canonical URL and verified status.
- **Deployment** — commit, deployment ID, versions and traffic split.
- **Verification** — HTTP, negative control and browser evidence.
- **Cache** — invalidation scope and result.
- **Cleanup** — fixtures and sessions closed.
- **Rollback** — recovery reference and outcome if used.
