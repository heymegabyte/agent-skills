---
description: Use /verify-production to check the running revision, browser journey and displayed data on the authorized production domain.
argument-hint: "[domain] (optional, defaults to the current project)"
---

# /verify-production

Use read-only checks. Keep production state intact. Report each untested condition explicitly.

## Establish the target and revision

- Run `node .claude/control-plane/ccctl.mjs resolve [domain]` from the project root. Confirm the canonical `prodUrl`, environment and Worker independently against the release record.
- When DNS is pending or the canonical endpoint is unavailable, production remains unverified. A temporary hostname can help diagnose a problem but cannot certify the public domain.
- Obtain the expected revision from the approved deployment. Check the provider’s version IDs and traffic allocation. For a gradual rollout, verify each intended version with supported targeting and record which version handled each probe.

## Check HTTP evidence

Use the following for HTML sites with the `/deploy` health contract. Set both variables from independent release evidence. Adjust the health path to the project.

```bash
node .claude/control-plane/ccctl.mjs verify "$RELEASE_URL" --revision "$RELEASE_REVISION" --asset /api/health
```

- Require a successful exit and `ok: true`. Repeat with a deliberately incorrect revision and expect exit 1 with the health check failing. Exit 2 signals invalid arguments. For a different schema use equivalent project checks.
- Check TLS, redirects, security headers and cache policy separately. Inspect the effective CSP, HSTS and MIME protections. Fetch critical assets and validate their types and contents. Test an unknown API path for an actual error.
- Basic `verify` without a revision follows redirects and accepts an asset by status. An HTML fallback can pass that check.

## Verify the user journey

- Start at the homepage using the authorized browser environment. Exercise the changed path at widths 375, 390, 768, 1024, 1280 and 1920. Assert visible content and interaction state. Inspect console errors, failed requests and unexpected HTTP statuses separately.
- Compare the displayed result with the approved source for the same synthetic tenant, filters, permissions and time window. Account for pagination and documented freshness. Investigate unexpected empty results.
- Report the URL, timestamp, deployment, observed revision, negative control, header results and browser evidence. Redact private data. Flag failures and incomplete coverage before claiming recovery.
