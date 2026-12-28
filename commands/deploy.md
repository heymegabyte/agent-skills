---
description: Use /deploy to publish and verify an existing revision without editing application code.
argument-hint: "[domain] [--preview]"
---

# /deploy

Release an existing revision. Use `/ship` when implementation is part of the request.

## Resolve the release

- Run `node .claude/control-plane/ccctl.mjs plan [domain] "deploy"`. Omit the optional domain for the current repository. Locate the installed `control-plane/ccctl.mjs` if the project has no copy. Below, `ccctl` means that Node entry point.
- Read the JSON envelope and require a resolved target. Compare the repository, account, Worker, environment, build commands and canonical hostname with the project configuration. Stop on conflicting ownership or unresolved targets.
- Record the authorized immutable revision. Inspect the proposed scripts before execution. Preserve concurrent edits and exclude unrelated work from the artifact.
- Prefer the configured ProjectSites.dev or Cloudflare integration. For REST use an injected, scoped `CLOUDFLARE_API_TOKEN`. On denied scope stop the affected operation. Never expose credentials in arguments, logs or reports.

## Build and publish

1. Select the preview or production path before any push. Acquire the target release lock. Record the current deployment, version IDs, traffic split and rollback constraints.
2. Run the required checks and build for that revision. If one approved pipeline owns these stages, use its results. A missing command requires inspecting the project scripts. A failed check blocks publication.
3. For production use one deployment authority. If Workers Builds owns the production branch, follow the authorized push through the matching build and deployment. Otherwise use the inspected project deployment command after the build completes.
4. Confirm the deployment and version match the source revision. Inspect cache keys and purge changed public URLs and relevant variants. Preserve unchanged immutable assets.

## Preview only

For `--preview`, use a configured isolated preview with separate bindings and access controls. Confirm the pipeline cannot promote it to production. Do not enable public aliases or change production DNS. If preview isolation is unavailable, report the blocker.

## Verify the result

- Use the canonical production URL or the authorized preview URL for the selected path. When DNS is pending and only a temporary hostname answers, production remains unverified.
- Check the installed `ccctl help` for revision support. Use the following contract for an HTML application whose health endpoint returns JSON with boolean `ok` and string `revision`. Supply the expected value from the release record.

```bash
ccctl verify "$RELEASE_URL" --revision "$RELEASE_REVISION" --asset /api/health
```

- Revision mode requires direct HTTPS 200 responses, nonempty HTML and same-origin JSON with `ok: true` and the exact revision. It rejects redirects. Use the actual health path. Keep health uncached at the origin and edge.
- For another contract use the project verifier with equivalent revision and failure checks. Basic `ccctl verify` follows redirects and checks asset status only. Check CSP, HSTS, content and asset types separately.
- Verify a deliberately wrong revision fails. Complete the homepage journey in a browser, check network failures and console errors, and compare rendered content with the expected release. Exercise all required breakpoints.

## Recover and report

On regression, halt promotion. Confirm that the prior version still supports the current bindings and data. Restore the authorized version or traffic allocation, invalidate affected URLs and repeat verification. Rollback cannot restore deleted resources or migrated data.

Release the lock after reconciliation. Report the environment, URL, commit, build and deployment identifiers, traffic split, browser and HTTP evidence, cache scope and recovery status. Label previews explicitly.
