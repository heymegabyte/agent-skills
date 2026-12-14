# Confirm uploads across R2 and D1

The old sample returned a public location before storage, buffered unbounded input and never wrote its metadata. The replacement makes a pending reservation the unit of retry. A verified digest and size precede the guarded transition. Retirement survives delayed writes.

## Section research

### 06-build-and-slice-loop/file-uploads-and-storage.md

- Lines 1–19. Bind a private bucket and separate local verification. [binding](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/), [private](https://developers.cloudflare.com/r2/buckets/public-buckets/), [sim](https://developers.cloudflare.com/workers/testing/miniflare/).
- Lines 20–26. Bound ingress and validate actual content before storage. [hono](https://hono.dev/docs/middleware/builtin/body-limit), [types](https://developer.mozilla.org/en-US/docs/Web/API/Blob/type), [worker](https://developers.cloudflare.com/workers/platform/limits/), [stream](https://developers.cloudflare.com/workers/runtime-apis/streams/).
- Lines 27–45. Define a strict ledger with primary reads and constrained ready rows. [primary](https://developers.cloudflare.com/d1/best-practices/read-replication/), [sqlite](https://www.sqlite.org/stricttables.html), [d1api](https://developers.cloudflare.com/d1/worker-api/d1-database/).
- Lines 46–68. Generate opaque IDs and bind a scoped reservation. [uuid](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID), [d1](https://developers.cloudflare.com/d1/worker-api/prepared-statements/).
- Lines 69–90. Bound the digest input, preserve first writes and verify R2 metadata. [digest](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest), [bucket](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/), [consistency](https://developers.cloudflare.com/r2/reference/consistency/), [limits](https://developers.cloudflare.com/r2/platform/limits/).
- Lines 91–111. Confirm state after conditional updates and retire before cleanup. [update](https://sqlite.org/lang_update.html), [d1](https://developers.cloudflare.com/d1/worker-api/prepared-statements/), [bucket](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/).
- Lines 112–118. Reconcile interrupted writes and use the catalog for listing. [primary](https://developers.cloudflare.com/d1/best-practices/read-replication/), [consistency](https://developers.cloudflare.com/r2/reference/consistency/), [d1](https://developers.cloudflare.com/d1/worker-api/prepared-statements/).
- Lines 119–124. Coordinate a React uploader, raw body and progress notices. [react](https://react.dev/reference/react/useEffect), [uppy](https://uppy.io/docs/react/), [core](https://uppy.io/docs/uppy/), [upload](https://uppy.io/docs/xhr-upload/), [progress](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html).
- Lines 125–130. Separate Tus offsets from S3 multipart state and expiration. [tus](https://uppy.io/docs/tus/), [protocol](https://tus.io/protocols/resumable-upload), [s3](https://uppy.io/docs/aws-s3/), [multipart](https://developers.cloudflare.com/r2/api/workers/workers-multipart-usage/), [caveats](https://developers.cloudflare.com/r2/objects/multipart-objects/), [curl](https://developers.cloudflare.com/r2/buckets/object-lifecycles/).

### tests/file-storage.test.mjs

- Lines 1–49. Extract the published code and exercise real SQLite statements with R2 doubles. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [node](https://nodejs.org/api/sqlite.html), [bucket](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/).
- Lines 50–70. Reject a conflicting retry after an unacknowledged write and recover the original. [consistency](https://developers.cloudflare.com/r2/reference/consistency/), [digest](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest).
- Lines 71–85. Check absent reservations, size limits and missing evidence. [worker](https://developers.cloudflare.com/workers/platform/limits/), [bucket](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/).
- Lines 86–100. Interleave retirement with metadata confirmation and repeat cleanup. [update](https://sqlite.org/lang_update.html), [d1](https://developers.cloudflare.com/d1/worker-api/prepared-statements/), [consistency](https://developers.cloudflare.com/r2/reference/consistency/).

## External boundary

Three offline tests ran against the source and extracted guide. A separate local Miniflare 5.20261208.1 run exercised Worker bindings with D1 and R2. It confirmed that a pending retry rejected conflicting bytes, returned the original receipt for matching bytes and removed the retired object. Hosted replication, format processing, multipart delivery and browser progress remain consumer checks.
