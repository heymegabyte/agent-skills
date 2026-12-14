# Protect active releases during R2 cleanup

Homepage references omit lazy assets, rollback builds and offline caches. Broad age rules could remove active objects.

## Section research

### 08-deploy-and-runtime-verification/r2-lifecycle.md

- Lines 1–11. Protect active, lazy, cached and rollback references through release ownership. [vite](https://vite.dev/guide/backend-integration), [workbox](https://developer.chrome.com/docs/workbox/modules/workbox-precaching/), [deploy](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/).
- Lines 12–17. Choose the intended inventory API and follow its pagination model. [rcli](https://developers.cloudflare.com/r2/reference/wrangler-commands/), [r2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/), [s3](https://developers.cloudflare.com/r2/api/s3/api/), [rest](https://developers.cloudflare.com/api/resources/r2/subresources/buckets/subresources/objects/methods/list/).
- Lines 18–44. Validate the immutable scope and constrain the comparison work. [limits](https://developers.cloudflare.com/r2/platform/limits/), [r2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/), [consistent](https://developers.cloudflare.com/r2/reference/consistency/).
- Lines 45–69. Reject unexpected objects, partial pages and cursor loops before returning any proposal. [r2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/), [consistent](https://developers.cloudflare.com/r2/reference/consistency/).
- Lines 70–77. Require a separate approved operation and verify edge behavior independently. [del](https://developers.cloudflare.com/r2/objects/delete-objects/), [locks](https://developers.cloudflare.com/r2/buckets/bucket-locks/), [purge](https://developers.cloudflare.com/cache/how-to/purge-cache/).
- Lines 78–83. Scope expiration, review retention protections and check storage class costs. [policy](https://developers.cloudflare.com/r2/buckets/object-lifecycles/), [locks](https://developers.cloudflare.com/r2/buckets/bucket-locks/), [cost](https://developers.cloudflare.com/r2/pricing/), [classes](https://developers.cloudflare.com/r2/buckets/storage-classes/).

### tests/release-inventory.test.mjs

- Lines 1–48. Check pagination, retirement boundaries and inventory mismatches using synthetic objects. [test](https://nodejs.org/api/test.html), [r2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/), [consistent](https://developers.cloudflare.com/r2/reference/consistency/).

### tests/release-inventory.runtime.mjs

- Lines 1–50. Run the example in a local Worker with object changes and a protected neighboring release. [sim](https://developers.cloudflare.com/workers/testing/miniflare/), [r2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/).

## External boundary

Miniflare exercises local R2 semantics. No hosted policy, lease, billing or deletion was exercised.
