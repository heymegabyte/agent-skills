## Decision

Use existing pure builders and Node test fixtures. Keep optional timings absent and reject invalid counts before arithmetic. Offline checks must distinguish observed values from expectations.

## Section research

### bin/lib/sovereign-8-pillar-agent-telemetry.ts

- Lines 1–19. Separate local payload construction from transport and keep timeout constants local. [ts](https://www.typescriptlang.org/docs/handbook/2/objects.html), [breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker).
- Lines 20–56. Treat the three package groups as a literal inventory. [ts](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 57–77. Use random hexadecimal identifiers and normalize incoming trace context. [crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [trace](https://www.w3.org/TR/trace-context/).
- Lines 78–98. Account for encoded separators, key collisions and aggregate size. [baggage](https://www.w3.org/TR/baggage/).
- Lines 99–127. Preserve metric-specific thresholds and omit unmeasured or nonfinite values. [vitals](https://web.dev/articles/vitals), [fcp](https://web.dev/articles/fcp), [ttfb](https://web.dev/articles/ttfb).
- Lines 128–146. Validate counts before arithmetic and reconcile ambiguous timeouts ahead of the retry cap. [integer](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger), [retry](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/).
- Lines 147–150. Keep scrubbing centralized before propagation. [baggage](https://www.w3.org/TR/baggage/).
- Lines 151–177. Separate storage and advertising decisions with explicit opt-in. [consent](https://developers.google.com/tag-platform/security/guides/consent).
- Lines 178–194. Keep local consent encodings and cookie parsing separate from collection evidence. [consent](https://developers.google.com/tag-platform/security/guides/consent), [ga](https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference).
- Lines 195–225. The purchase fixture carries item data and transaction identity. Collection remains caller controlled. [ga](https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference).
- Lines 226–248. Evaluate the local routing window across midnight using UTC. [utc](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/getUTCHours).
- Lines 249–268. Limit browser configuration to named public settings. [vite](https://vite.dev/guide/env-and-mode).
- Lines 269–294. Compare each cooldown with a supplied clock. [breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker).
- Lines 295–314. Reserve maintenance before reading single-link snapshots. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 315–334. Flush staged bytes and compare the source before replacement. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 335–360. Publish the archive before clearing inputs and preserve journal ownership. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 361–385. Keep optional usage distinct from a measured zero. [finite](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 386–410. Check derived estimates before returning rounded utilization. [finite](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 411–435. Treat declared zone settings as configuration fields. [ts](https://www.typescriptlang.org/docs/handbook/2/objects.html), [rules](https://developers.cloudflare.com/rules/).
- Lines 436–473. Retain the local rule inventory without asserting deployment. [rules](https://developers.cloudflare.com/rules/).
- Lines 474–507. Keep optional survey responses separate from flag evaluations. [flag](https://posthog.com/docs/feature-flags/creating-feature-flags), [survey](https://posthog.com/docs/surveys/implementing-custom-surveys).
- Lines 508–542. Emit elapsed seconds only for completed measurements, preserving zero. [cron](https://develop.sentry.dev/sdk/telemetry/check-ins/), [session](https://develop.sentry.dev/sdk/telemetry/sessions/).
- Lines 543–570. Bind scores to trace, observation and name with typed values. [score](https://langfuse.com/docs/evaluation/evaluation-methods/scores-via-sdk), [crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 571–586. Validate trace context and optional preview metadata. [trace](https://www.w3.org/TR/trace-context/), [http](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 587–604. Count only unique observations and preserve unknown fields. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 605–628. Distinguish missing permission evidence from explicit denials. [ts](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 629–644. Keep repository evidence optional per axis. [ts](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 645–664. Count web attributes only when membership is known. [ts](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 665–684. Give canonical event and consent fields priority over attributes. [layer](https://developers.google.com/tag-platform/tag-manager/datalayer), [consent](https://developers.google.com/tag-platform/security/guides/consent).
- Lines 685–717. Reserve parameter capacity for trace and session identity. [ga](https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference), [integer](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 718–747. Validate latency and exit status before producing event records. [ai](https://posthog.com/docs/llm-analytics/manual-capture), [finite](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 748–779. Share trace identity and connect the span to its parent. [ai](https://posthog.com/docs/llm-analytics/manual-capture).
- Lines 780–802. Keep measured token counts separate from character estimates. [ai](https://posthog.com/docs/llm-analytics/manual-capture).
- Lines 803–816. Emit feedback only when explicitly supplied. [ai](https://posthog.com/docs/llm-analytics/manual-capture).
- Lines 817–851. Normalize endpoint mounts and identify legacy paths locally. [langfuse](https://langfuse.com/docs/opentelemetry/get-started).
- Lines 852–879. Validate interval bounds before converting milliseconds to nanoseconds. [otlp](https://opentelemetry.io/docs/specs/otlp/), [integer](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 880–900. Include model usage, agent identity and optional conversation keys. [otlp](https://opentelemetry.io/docs/specs/otlp/), [langfuse](https://langfuse.com/docs/opentelemetry/get-started).
- Lines 901–922. Preserve reserved attributes and encode each additional scalar by type. [otlp](https://opentelemetry.io/docs/specs/otlp/).
- Lines 923–958. Serialize hexadecimal IDs, status and timestamps inside the span hierarchy. [otlp](https://opentelemetry.io/docs/specs/otlp/).
- Lines 959–974. Keep errors and slow traces ahead of deterministic sampling. [sampling](https://opentelemetry.io/docs/concepts/sampling/).
- Lines 975–1002. Hash ordered system blocks with sorted tool names. [crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 1003–1029. Preserve separate ingestion and validity times for each edge. [history](https://martinfowler.com/articles/bitemporal-history.html).
- Lines 1030–1069. Maintain supersession links when facts change. [history](https://martinfowler.com/articles/bitemporal-history.html).
- Lines 1070–1088. Compact only eligible legacy spools and recount retained lines. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 1089–1100. Retain a local grouping fingerprint alongside event identity. [envelope](https://develop.sentry.dev/sdk/data-model/envelopes/).
- Lines 1101–1125. Route envelope items using the project and optional path prefix. [envelope](https://develop.sentry.dev/sdk/data-model/envelopes/).
- Lines 1126–1155. Keep event identity consistent across the envelope and its item. [envelope](https://develop.sentry.dev/sdk/data-model/envelopes/).
- Lines 1156–1184. Define explicit collectors and allowed methods in the generated worker. [binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/http/), [http](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 1185–1203. Forward a bounded header set and preserve streaming bodies. [request](https://developers.cloudflare.com/workers/runtime-apis/request/).
- Lines 1204–1228. Distinguish timeouts from other failures and preserve conditional responses. [response](https://developers.cloudflare.com/workers/runtime-apis/response/), [http](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 1229–1255. Keep fixed collection routes distinct from service bindings. [binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/http/), [request](https://developers.cloudflare.com/workers/runtime-apis/request/).
- Lines 1256–1273. Check local masking and the generated trace format offline. [trace](https://www.w3.org/TR/trace-context/).
- Lines 1274–1282. Require both advertising decisions as well as storage defaults. [consent](https://developers.google.com/tag-platform/security/guides/consent).
- Lines 1283–1291. Confirm a scrubbed envelope and versioned endpoint. [envelope](https://develop.sentry.dev/sdk/data-model/envelopes/).
- Lines 1292–1315. Verify actual trace and span IDs and both usage attributes. [otlp](https://opentelemetry.io/docs/specs/otlp/), [langfuse](https://langfuse.com/docs/opentelemetry/get-started).
- Lines 1316–1339. Verify the parent chain and all trace references in the three-event fixture. [ai](https://posthog.com/docs/llm-analytics/manual-capture).
- Lines 1340–1357. Require one superseded fact and one active fact. [history](https://martinfowler.com/articles/bitemporal-history.html).
- Lines 1358–1369. Capture observations once for both decisions and diagnostics. [vitals](https://web.dev/articles/vitals), [breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker).
- Lines 1370–1384. Keep transport constants distinct from schema and parentage checks. [breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker), [otlp](https://opentelemetry.io/docs/specs/otlp/), [ai](https://posthog.com/docs/llm-analytics/manual-capture).
- Lines 1385–1396. Check the fact transition and encoded agent context. [history](https://martinfowler.com/articles/bitemporal-history.html), [baggage](https://www.w3.org/TR/baggage/).
- Lines 1397–1403. Evaluate all advertised metrics, delay and terminal status. [vitals](https://web.dev/articles/vitals), [retry](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/).
- Lines 1404–1411. Keep consent bit examples scoped to local fixtures. [consent](https://developers.google.com/tag-platform/security/guides/consent).
- Lines 1412–1426. Check routing times and public setting selection. [utc](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/getUTCHours), [vite](https://vite.dev/guide/env-and-mode).
- Lines 1427–1433. Verify both expired removal and active retention. [breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker).
- Lines 1434–1441. Treat synthetic credit arithmetic as an estimate. [finite](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 1442–1462. Check configured rule and zone values locally. [rules](https://developers.cloudflare.com/rules/).
- Lines 1463–1475. Exercise the optional survey branch. [flag](https://posthog.com/docs/feature-flags/creating-feature-flags), [survey](https://posthog.com/docs/surveys/implementing-custom-surveys).
- Lines 1476–1485. Construct a check-in without fabricating elapsed time. [cron](https://develop.sentry.dev/sdk/telemetry/check-ins/).
- Lines 1486–1499. Check numeric scoring and tagging headers. [score](https://langfuse.com/docs/evaluation/evaluation-methods/scores-via-sdk), [trace](https://www.w3.org/TR/trace-context/).
- Lines 1500–1506. Compare normalization type and scope independently. [normalization](https://developers.cloudflare.com/rules/normalization/).
- Lines 1507–1514. Contrast missing permissions with mixed observed grants. [ts](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 1515–1523. Verify local cache and compression choices. [rules](https://developers.cloudflare.com/rules/).
- Lines 1524–1530. Keep partial repository counts observation based. [ts](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 1531–1545. Aggregate checks under an offline scope and preserve aliases. [test](https://nodejs.org/docs/latest-v24.x/api/test.html).

### tests/telemetry-results.test.ts

- Lines 1–8. Use native tests with isolated file helpers. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 9–21. Reject invalid attempt counts and test all retry delays plus timeout outcomes. [retry](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/), [integer](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 22–33. Distinguish missing, pending, zero and invalid execution times. [cron](https://develop.sentry.dev/sdk/telemetry/check-ins/), [finite](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 34–52. Exercise invalid AI measurements and verify zero survives serialization. [ai](https://posthog.com/docs/llm-analytics/manual-capture), [assert](https://nodejs.org/docs/latest-v24.x/api/assert.html).
- Lines 53–58. Copy local fixtures into a fresh directory and register automatic cleanup. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 59–65. Perturb five independent observations in disposable sources. [consent](https://developers.google.com/tag-platform/security/guides/consent), [vitals](https://web.dev/articles/vitals), [breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker), [ai](https://posthog.com/docs/llm-analytics/manual-capture), [otlp](https://opentelemetry.io/docs/specs/otlp/).
- Lines 66–76. Require a unique substitution and exactly one named failure per variant. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [assert](https://nodejs.org/docs/latest-v24.x/api/assert.html).
