## Authority

Follow [production delivery](../../../rules/production-delivery-closure.md), [release safety](../../../rules/complete-saas-before-first-review.md) and [manual workflows](../../../rules/github-actions-manual-only.md). Preserve the existing routing metadata.

## Evidence

- Treat a linked test as a coverage claim until its result and negative control prove the required behavior.
- Check the active release before trusting browser assertions. Separate infrastructure failures from application regressions.
- Follow [Cloudflare rollback constraints](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/) and [Playwright isolation](https://playwright.dev/docs/best-practices).

## Verification

Check the real router, required links and strict change validation. Inspect the rule for unsupported publication shortcuts and prove the checks reject a missing safety condition.
