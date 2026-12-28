## Decision

Use one attempt loop for transport failures and retryable HTTP statuses. Keep response ownership with the caller on every terminal HTTP outcome. The application must ensure its upstream deduplicates keyed writes and avoid modifying buffered body contents until completion.

Use an isolate-local named circuit with one probe at a time. Opening or resetting the circuit advances its generation, so previous pending operations still return to their callers without overwriting current state.

## Research by section

### template/utils/fetch-with-retry.ts

- Lines 1–37. Declare explicit error fields for native loading and preserve transport causes. [Node 24 type stripping](https://nodejs.org/docs/latest-v24.x/api/typescript.html) [Error causes](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause)
- Lines 38–72. Preserve timeout metadata and expose the breaker name separately from the error name. [TypeScript classes](https://nodejs.org/api/typescript.html) [Circuit states](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker)
- Lines 73–118. Separate retry safety from transient status classification. Expose optional key generation for servers that support it. [HTTP idempotency](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2) [Key reuse example](https://docs.stripe.com/api/idempotent_requests)
- Lines 119–145. Bound timer arithmetic, preserve abort reasons and detach listeners on either settlement path. [Node timers](https://nodejs.org/api/timers.html) [DOM cancellation](https://dom.spec.whatwg.org/) [Abort checks](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/throwIfAborted)
- Lines 146–161. Keep the original five eligible HTTP statuses. Application policies can classify failures independently. [Retry policies](https://docs.cloud.google.com/storage/docs/retry-strategy) [Fetch responses](https://fetch.spec.whatwg.org/)
- Lines 162–181. Accept decimal integer seconds and HTTP date forms. Reject signed or fractional delays before permissive date parsing. [HTTP Retry-After](https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.3) [Date parsing caveats](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse)
- Lines 182–208. Clear the deadline on successful or failed settlement. Racing a promise alone cannot stop the underlying operation. [Timeout behavior](https://nodejs.org/api/timers.html) [Fetch cancellation](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)
- Lines 209–244. Validate thresholds and document the scope of the in-memory registry. [Worker lifecycle](https://developers.cloudflare.com/workers/runtime-apis/fetch/) [Circuit breaker pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker)
- Lines 245–289. Reject a concurrent probe synchronously before invoking its factory and isolate stale outcomes by generation. [Recovery traffic limits](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker) [Retry pressure](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)
- Lines 290–325. Preserve the API, snapshot top-level request options and reject unbounded retry counts or invalid delays. [Request initialization](https://fetch.spec.whatwg.org/) [Timer limits](https://nodejs.org/api/timers.html)
- Lines 326–344. Combine both signals and generate a key once. Suppress stream replays and retries for unkeyed non-idempotent methods. [Signal combination](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/any_static) [Web Crypto](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID) [Body consumption](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)
- Lines 345–357. Abort before wrapping exhaustion. Keep a failed transport's cause and the last HTTP status available independently. [Abort reasons](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/throwIfAborted) [Error causes](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error/cause)
- Lines 358–371. Cancel discarded bodies, avoid jittering server deadlines and return excessive delays to the caller. [Worker connection limits](https://developers.cloudflare.com/workers/platform/limits/) [Undici resource management](https://github.com/nodejs/undici) [Retry-After syntax](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After)

### tests/fetch-retry.test.ts

- Lines 1–38. Load directly with native Node, mock fetch for all cases and assert the status and network error boundaries. [Node testing](https://nodejs.org/docs/latest-v24.x/api/test.html) [Assertion APIs](https://nodejs.org/api/assert.html)
- Lines 39–68. Exercise keyed, unkeyed and streaming requests. Ensure every retry preserves the key and leaves caller headers unchanged. [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2) [Repeatable writes](https://docs.stripe.com/api/idempotent_requests)
- Lines 69–105. Preserve both signal sources and the final AbortError. Count retained listeners on cancellation and successful wake. [Event listeners](https://nodejs.org/api/events.html) [Combined abort signals](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/any_static)
- Lines 106–123. Ensure cancellation begins without waiting forever for a second stream reader. Retain response ownership on over-budget hints. [Stream cancellation](https://developer.mozilla.org/en-US/docs/Web/API/ReadableStream/cancel) [Worker limits](https://developers.cloudflare.com/workers/platform/limits/)
- Lines 124–144. Use controlled time and deterministic jitter to distinguish HTTP-date, seconds and malformed retry delays. [Mock timers](https://nodejs.org/docs/latest-v24.x/api/test.html) [Retry-After](https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.3)
- Lines 145–157. Reject invalid timing and retry arguments before issuing a request, then exercise all timeout outcomes. [Timer limits](https://nodejs.org/api/timers.html) [Rejection assertions](https://nodejs.org/api/assert.html)
- Lines 158–194. Control completion order with deferred promises and test concurrent probes, custom predicates, resets and late responses. [Circuit transitions](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker) [Node testing](https://nodejs.org/docs/latest-v24.x/api/test.html)
- Lines 195–214. Mutate the original request while the transport backs off and verify the initial method and upper delay limit. [Request options](https://fetch.spec.whatwg.org/) [Jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)

## Verification

- The original import failed under Node 24.24.0. The compatibility transform exposed nine failed tests and one timed-out case. A later mutation test reproduced GET turning into POST.
- All 14 tests pass without transformation. TypeScript 7.0.2 checks the helper in strict mode with ES2022 and DOM libraries. The template validator reports zero errors and its existing Zod warning.
- Tests use local response streams, mock fetch and controlled time. No remote service, deployed Worker, or provider-side write deduplication was exercised.
