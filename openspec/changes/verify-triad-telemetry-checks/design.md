## Decision

The legacy acknowledgement check inherited the host. A Cloud response could therefore fail before the legacy result was read. Use explicit endpoints and count unexpected calls outside the client, which catches transport exceptions.

The isolated baseline passed five independent mutations. The updated tests detect removal of deadline propagation, acknowledgement ID matching, cache writes, Codex support and unique package registration. Each run leaves zero fixture directories. These checks establish offline behavior only.

## Section research

### tests/triad-convergence-and-langfuse.test.ts

- Lines 1–11. Use strict assertions and actual client and validator imports with the native runner. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 12–24. Register cleanup immediately and inject a successful legacy response. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 25–36. Verify delivery counters and the absence of spooling. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Response/status).
- Lines 37–57. Distinguish consecutive transport failures from a stalled request. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker).
- Lines 58–72. Verify that three failures prevent a fourth outbound call. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker).
- Lines 73–85. Check event order, recovery boundary and queue permissions. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 86–101. Use a test-scoped mock to observe the deadline factory. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 102–111. Verify signal identity and configured delay independently of scheduler timing. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static).
- Lines 112–127. Check Cloud endpoint and ingestion version in the OTLP transport. [langfuse.com](https://langfuse.com/docs/opentelemetry/get-started).
- Lines 128–140. Retain a rejected span and compare both submissions after replay. [opentelemetry.io](https://opentelemetry.io/docs/specs/otlp/).
- Lines 141–160. Use a temporary queue directory and count unexpected transports externally. [nodejs.org](https://nodejs.org/api/process.html).
- Lines 161–179. Separate Cloud destinations and restore the original environment. [langfuse.com](https://langfuse.com/docs/opentelemetry/get-started).
- Lines 180–193. Queue one failing event before opening competing SQLite clients. [www.sqlite.org](https://www.sqlite.org/isolation.html).
- Lines 194–210. Pause the drainer at its transport and surface a premature return. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/withResolvers).
- Lines 211–230. Check duplicate submissions, await settlement and preserve late arrivals. [www.sqlite.org](https://www.sqlite.org/isolation.html).
- Lines 231–246. Explicitly exercise legacy rejection and wrong and correct acknowledgements. Exact JSON comes from the local client. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/207).
- Lines 247–260. Compare retained bytes before allowing a matching acknowledgement to clear the queue. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 261–284. Preserve incomplete records and observe zero send attempts externally. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 285–298. Cache one successful prompt and simulate a transport outage. [langfuse.com](https://langfuse.com/docs/prompt-management/features/caching).
- Lines 299–307. Verify per-name fallback, encoded paths and fallback counts. [langfuse.com](https://langfuse.com/docs/prompt-management/features/caching).
- Lines 308–326. Register temporary repository cleanup and create proposal, design and task fixtures. [github.com](https://github.com/Fission-AI/OpenSpec).
- Lines 327–331. Check actionable task counts and the completion count. [github.github.com](https://github.github.com/gfm/).
- Lines 332–340. Check the expected branch-relative proposal link in the issue. [docs.github.com](https://docs.github.com/en/repositories/working-with-files/using-files/getting-permanent-links-to-files).
- Lines 341–353. Exercise each supported local architect label and reject a forbidden design declaration alongside a valid proposal. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 354–368. Check forbidden proposal metadata separately. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 369–379. Read the checked-in catalog and both documents relative to the test. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 380–391. Require unique names across the three tiers and tokenize scoped identifiers. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 392–399. Verify the complete scoped name in both documentation sets. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/scope).
- Lines 400–410. Reject legacy vendor labels as package names across all three surfaces. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/scope).
