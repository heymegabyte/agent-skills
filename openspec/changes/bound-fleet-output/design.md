## Decision

Bound output before parsing it. The local limits are 16 MiB of stdout, 1 MiB of retained diagnostics, 2 MiB per record, 100,000 nonempty records and 1 MiB of reply text. These limits are host choices.

An interrupted stream can hide actions that already ran. Reject it without resending the task. Keep retry handling for ordinary pre-action failure. Independent tests use simulated provider programs.

## Section research

### control-plane/openclaw-fleet/cli.ts

- Lines 1–34. Keep the executable Node entry point and plugin output aligned. Type stripping alone cannot validate runtime input. [ts](https://nodejs.org/docs/latest-v24.x/api/typescript.html), [module](https://nodejs.org/docs/latest-v24.x/api/module.html), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 35–59. Treat effort tiers and category patterns as local scheduling preferences. [ts](https://nodejs.org/docs/latest-v24.x/api/typescript.html), [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html).
- Lines 60–91. Bound routine runs and retain the explicit frontier override. [timer](https://nodejs.org/docs/latest-v24.x/api/timers.html), [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html).
- Lines 92–122. Preserve distinct review and visual recommendations for deeper work. [timer](https://nodejs.org/docs/latest-v24.x/api/timers.html), [process](https://nodejs.org/docs/latest-v24.x/api/process.html).
- Lines 123–162. Apply separate local limits for events, records, reply text, transport and diagnostics. [buf](https://nodejs.org/docs/latest-v24.x/api/buffer.html), [stream](https://nodejs.org/docs/latest-v24.x/api/stream.html).
- Lines 163–216. Keep the existing child environment boundary and structured result fields. [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html), [ts](https://nodejs.org/docs/latest-v24.x/api/typescript.html).
- Lines 217–255. Check only the source and synthetic provider environment. No real account files or credentials were used. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [privacy](https://opentelemetry.io/docs/security/handling-sensitive-data/).
- Lines 256–294. Keep active cooldowns and discard expired entries. Provider labels remain deployment-specific. [breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 295–345. Preserve the existing circuit state transition on accepted replies and rate limits. [breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 346–376. Resolve handoff files by workspace and tolerate a missing previous snapshot. [crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 377–406. Keep bounded Git history observations separate from the final answer. [git](https://git-scm.com/docs/git-diff), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 407–427. Limit recursive trace serialization and keep free-form diagnostics local. [privacy](https://opentelemetry.io/docs/security/handling-sensitive-data/), [otel](https://opentelemetry.io/docs/specs/otel/trace/api/).
- Lines 428–474. Accept selected counters and provenance fields instead of arbitrary nested payloads. [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite), [rtk](https://github.com/rtk-ai/rtk).
- Lines 475–513. Validate incoming trace identifiers and allocate independent span IDs. [trace](https://www.w3.org/TR/trace-context/), [otel](https://opentelemetry.io/docs/specs/otel/trace/api/).
- Lines 514–564. Keep local journal delivery independent of remote availability. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [privacy](https://opentelemetry.io/docs/security/handling-sensitive-data/).
- Lines 565–586. Check endpoint shape and derive span start and end in nanoseconds. [lang](https://langfuse.com/docs/opentelemetry/get-started), [abort](https://nodejs.org/docs/latest-v24.x/api/globals.html).
- Lines 587–628. Correlate the generation and parent trace while retaining distinct span identifiers. [lang](https://langfuse.com/docs/opentelemetry/get-started), [trace](https://www.w3.org/TR/trace-context/).
- Lines 629–687. Only report accepted telemetry after examining the response and partial rejection counts. [otel](https://opentelemetry.io/docs/specs/otel/trace/api/), [http](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 688–750. Batch explicit usage observations and isolate delivery failure from provider status. [posthog](https://posthog.com/docs/api/capture-v1), [privacy](https://opentelemetry.io/docs/security/handling-sensitive-data/).
- Lines 751–767. Preserve quoted strings in pinned JSONC configuration. [json](https://www.rfc-editor.org/rfc/rfc8259), [open](https://opencode.ai/docs/cli/).
- Lines 768–788. Bound the host graph request and its synchronous helper output. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [path](https://nodejs.org/docs/latest-v24.x/api/path.html).
- Lines 789–830. Match graph options to the selected workspace and produce client-specific arguments. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), [path](https://nodejs.org/docs/latest-v24.x/api/path.html).
- Lines 831–863. Dispatch with a per-attempt environment and the approved graph binding. [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 864–911. Check graph collisions and the local Context Mode pin before assembling server settings. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), [claude](https://code.claude.com/docs/en/headless).
- Lines 912–962. Keep Codex command arguments distinct from its input stream. [codex](https://developers.openai.com/codex/noninteractive/), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 963–1014. Preserve Claude system prompt files and turn limits on both routes. [claude](https://code.claude.com/docs/en/headless), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 1015–1050. The local Google launcher is agy. Validate its observed format with fixtures and keep OpenCode model selection separate. [open](https://opencode.ai/docs/cli/), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 1051–1089. Reset pre-tool text and join sequential text deltas without inserting line breaks or dropping spaces. [buf](https://nodejs.org/docs/latest-v24.x/api/buffer.html), [ndjson](https://jsonlines.org/).
- Lines 1090–1118. Iterate over lines without allocating a full split array. Reject broken JSON object frames and cap nonempty events. [json](https://www.rfc-editor.org/rfc/rfc8259), [ndjson](https://jsonlines.org/).
- Lines 1119–1150. Correlate completed graph calls by ID and retain session metadata. [claude](https://code.claude.com/docs/en/headless), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 1151–1163. Exercise the observed agent_response format with Unicode delta fixtures. [ndjson](https://jsonlines.org/), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 1164–1193. A command start invalidates earlier narration even without a completion event. [codex](https://developers.openai.com/codex/noninteractive/), [ndjson](https://jsonlines.org/).
- Lines 1194–1218. Separate numeric usage from provider errors and final content. [codex](https://developers.openai.com/codex/noninteractive/), [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 1219–1260. Reject unsuccessful structured replies in both observed result envelopes. [json](https://www.rfc-editor.org/rfc/rfc8259), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 1261–1286. Treat terminal errors as failures and clear stale text on assistant tool use. [claude](https://code.claude.com/docs/en/headless), [codex](https://developers.openai.com/codex/noninteractive/).
- Lines 1287–1318. Keep completed graph accounting distinct from subsequent OpenCode answer text. [open](https://opencode.ai/docs/cli/), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 1319–1359. Isolate the child process group and signal it on incomplete capture or deadline. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [timer](https://nodejs.org/docs/latest-v24.x/api/timers.html).
- Lines 1360–1389. Drain stderr while retaining a capped prefix and marker. Decode stdout strictly after capture. [buf](https://nodejs.org/docs/latest-v24.x/api/buffer.html), [util](https://nodejs.org/docs/latest-v24.x/api/util.html).
- Lines 1390–1411. Count bytes across chunks and permit a CRLF terminator at the exact record boundary. [stream](https://nodejs.org/docs/latest-v24.x/api/stream.html), [buf](https://nodejs.org/docs/latest-v24.x/api/buffer.html).
- Lines 1412–1430. Treat signals and early pipe closure separately from a normal exit. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [errors](https://nodejs.org/docs/latest-v24.x/api/errors.html).
- Lines 1431–1460. Retain provider selection and the existing strict executable readiness check. [process](https://nodejs.org/docs/latest-v24.x/api/process.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 1461–1495. Keep the parent environment separate from child launch settings. [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html), [process](https://nodejs.org/docs/latest-v24.x/api/process.html).
- Lines 1496–1544. Review legacy environment handling as source only. Do not use account material in tests. [privacy](https://opentelemetry.io/docs/security/handling-sensitive-data/), [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html).
- Lines 1545–1585. Compute the remaining local deadline using a monotonic clock. [perf](https://nodejs.org/docs/latest-v24.x/api/perf_hooks.html), [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 1586–1622. Determine the runtime root and preserve graph restrictions across installed locations. [path](https://nodejs.org/docs/latest-v24.x/api/path.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 1623–1677. Keep each route’s ordered provider choices, including the single-route cases. [breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker), [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html).
- Lines 1678–1706. Create run-specific paths and load prior workspace context before launch. [breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 1707–1739. Aggregate only validated counters and consistent provenance. [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite), [rtk](https://github.com/rtk-ai/rtk).
- Lines 1740–1786. Check time before launch and preserve the pinned runtime choice. [timer](https://nodejs.org/docs/latest-v24.x/api/timers.html), [open](https://opencode.ai/docs/cli/).
- Lines 1787–1824. Require one graph source and keep tool declarations unambiguous. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), [open](https://opencode.ai/docs/cli/).
- Lines 1825–1861. Retain provider-specific prompt transport and private metrics setup. [buf](https://nodejs.org/docs/latest-v24.x/api/buffer.html), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 1862–1909. Bound optional tool discovery and keep hook receipts tied to the selected runtime. [rtk](https://github.com/rtk-ai/rtk), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 1910–1950. Stop all fallbacks if the captured stream may be incomplete. [perf](https://nodejs.org/docs/latest-v24.x/api/perf_hooks.html), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 1951–1987. Isolate optional receipt collection from acceptance and retry logic. [rtk](https://github.com/rtk-ai/rtk), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 1988–2015. Separate native estimates from provider usage. Replay is unsafe after reported actions. [rtk](https://github.com/rtk-ai/rtk), [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 2016–2058. Require a successful exit and nonempty final reply before recording success. [codex](https://developers.openai.com/codex/noninteractive/), [breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker).
- Lines 2059–2099. Require a successful HTTP response before reading fallback content. No live paid call was made. [ds](https://api-docs.deepseek.com/api/create-chat-completion), [http](https://www.rfc-editor.org/rfc/rfc9110), [abort](https://nodejs.org/docs/latest-v24.x/api/globals.html).
- Lines 2100–2143. Collect revision and bounded metrics without substituting them for the attempt status. [git](https://git-scm.com/docs/git-diff), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 2144–2173. Record the adapter digest, execution outcome and scoped counters. [crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [trace](https://www.w3.org/TR/trace-context/).
- Lines 2174–2191. Keep telemetry receipts optional and signal unsuccessful attempts on stderr. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [lang](https://langfuse.com/docs/opentelemetry/get-started).
- Lines 2192–2212. Publish one JSON reply and set exitCode to allow pending stdout writes to complete. [process](https://nodejs.org/docs/latest-v24.x/api/process.html), [json](https://www.rfc-editor.org/rfc/rfc8259).

### control-plane/openclaw-fleet/cli.mjs

The distributed copy shares line numbers with the TypeScript input. Validate every range by generated byte comparison and exercise the executable separately. Type declarations become blank lines.

- Lines 1–34. Keep the executable Node entry point and plugin output aligned. Type stripping alone cannot validate runtime input. [ts](https://nodejs.org/docs/latest-v24.x/api/typescript.html), [module](https://nodejs.org/docs/latest-v24.x/api/module.html), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 35–59. Treat effort tiers and category patterns as local scheduling preferences. [ts](https://nodejs.org/docs/latest-v24.x/api/typescript.html), [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html).
- Lines 60–91. Bound routine runs and retain the explicit frontier override. [timer](https://nodejs.org/docs/latest-v24.x/api/timers.html), [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html).
- Lines 92–122. Preserve distinct review and visual recommendations for deeper work. [timer](https://nodejs.org/docs/latest-v24.x/api/timers.html), [process](https://nodejs.org/docs/latest-v24.x/api/process.html).
- Lines 123–162. Apply separate local limits for events, records, reply text, transport and diagnostics. [buf](https://nodejs.org/docs/latest-v24.x/api/buffer.html), [stream](https://nodejs.org/docs/latest-v24.x/api/stream.html).
- Lines 163–216. Keep the existing child environment boundary and structured result fields. [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html), [ts](https://nodejs.org/docs/latest-v24.x/api/typescript.html).
- Lines 217–255. Check only the source and synthetic provider environment. No real account files or credentials were used. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [privacy](https://opentelemetry.io/docs/security/handling-sensitive-data/).
- Lines 256–294. Keep active cooldowns and discard expired entries. Provider labels remain deployment-specific. [breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 295–345. Preserve the existing circuit state transition on accepted replies and rate limits. [breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 346–376. Resolve handoff files by workspace and tolerate a missing previous snapshot. [crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 377–406. Keep bounded Git history observations separate from the final answer. [git](https://git-scm.com/docs/git-diff), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 407–427. Limit recursive trace serialization and keep free-form diagnostics local. [privacy](https://opentelemetry.io/docs/security/handling-sensitive-data/), [otel](https://opentelemetry.io/docs/specs/otel/trace/api/).
- Lines 428–474. Accept selected counters and provenance fields instead of arbitrary nested payloads. [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite), [rtk](https://github.com/rtk-ai/rtk).
- Lines 475–513. Validate incoming trace identifiers and allocate independent span IDs. [trace](https://www.w3.org/TR/trace-context/), [otel](https://opentelemetry.io/docs/specs/otel/trace/api/).
- Lines 514–564. Keep local journal delivery independent of remote availability. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [privacy](https://opentelemetry.io/docs/security/handling-sensitive-data/).
- Lines 565–586. Check endpoint shape and derive span start and end in nanoseconds. [lang](https://langfuse.com/docs/opentelemetry/get-started), [abort](https://nodejs.org/docs/latest-v24.x/api/globals.html).
- Lines 587–628. Correlate the generation and parent trace while retaining distinct span identifiers. [lang](https://langfuse.com/docs/opentelemetry/get-started), [trace](https://www.w3.org/TR/trace-context/).
- Lines 629–687. Only report accepted telemetry after examining the response and partial rejection counts. [otel](https://opentelemetry.io/docs/specs/otel/trace/api/), [http](https://www.rfc-editor.org/rfc/rfc9110).
- Lines 688–750. Batch explicit usage observations and isolate delivery failure from provider status. [posthog](https://posthog.com/docs/api/capture-v1), [privacy](https://opentelemetry.io/docs/security/handling-sensitive-data/).
- Lines 751–767. Preserve quoted strings in pinned JSONC configuration. [json](https://www.rfc-editor.org/rfc/rfc8259), [open](https://opencode.ai/docs/cli/).
- Lines 768–788. Bound the host graph request and its synchronous helper output. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [path](https://nodejs.org/docs/latest-v24.x/api/path.html).
- Lines 789–830. Match graph options to the selected workspace and produce client-specific arguments. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), [path](https://nodejs.org/docs/latest-v24.x/api/path.html).
- Lines 831–863. Dispatch with a per-attempt environment and the approved graph binding. [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 864–911. Check graph collisions and the local Context Mode pin before assembling server settings. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), [claude](https://code.claude.com/docs/en/headless).
- Lines 912–962. Keep Codex command arguments distinct from its input stream. [codex](https://developers.openai.com/codex/noninteractive/), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 963–1014. Preserve Claude system prompt files and turn limits on both routes. [claude](https://code.claude.com/docs/en/headless), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 1015–1050. The local Google launcher is agy. Validate its observed format with fixtures and keep OpenCode model selection separate. [open](https://opencode.ai/docs/cli/), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 1051–1089. Reset pre-tool text and join sequential text deltas without inserting line breaks or dropping spaces. [buf](https://nodejs.org/docs/latest-v24.x/api/buffer.html), [ndjson](https://jsonlines.org/).
- Lines 1090–1118. Iterate over lines without allocating a full split array. Reject broken JSON object frames and cap nonempty events. [json](https://www.rfc-editor.org/rfc/rfc8259), [ndjson](https://jsonlines.org/).
- Lines 1119–1150. Correlate completed graph calls by ID and retain session metadata. [claude](https://code.claude.com/docs/en/headless), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 1151–1163. Exercise the observed agent_response format with Unicode delta fixtures. [ndjson](https://jsonlines.org/), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 1164–1193. A command start invalidates earlier narration even without a completion event. [codex](https://developers.openai.com/codex/noninteractive/), [ndjson](https://jsonlines.org/).
- Lines 1194–1218. Separate numeric usage from provider errors and final content. [codex](https://developers.openai.com/codex/noninteractive/), [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 1219–1260. Reject unsuccessful structured replies in both observed result envelopes. [json](https://www.rfc-editor.org/rfc/rfc8259), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 1261–1286. Treat terminal errors as failures and clear stale text on assistant tool use. [claude](https://code.claude.com/docs/en/headless), [codex](https://developers.openai.com/codex/noninteractive/).
- Lines 1287–1318. Keep completed graph accounting distinct from subsequent OpenCode answer text. [open](https://opencode.ai/docs/cli/), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
- Lines 1319–1359. Isolate the child process group and signal it on incomplete capture or deadline. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [timer](https://nodejs.org/docs/latest-v24.x/api/timers.html).
- Lines 1360–1389. Drain stderr while retaining a capped prefix and marker. Decode stdout strictly after capture. [buf](https://nodejs.org/docs/latest-v24.x/api/buffer.html), [util](https://nodejs.org/docs/latest-v24.x/api/util.html).
- Lines 1390–1411. Count bytes across chunks and permit a CRLF terminator at the exact record boundary. [stream](https://nodejs.org/docs/latest-v24.x/api/stream.html), [buf](https://nodejs.org/docs/latest-v24.x/api/buffer.html).
- Lines 1412–1430. Treat signals and early pipe closure separately from a normal exit. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [errors](https://nodejs.org/docs/latest-v24.x/api/errors.html).
- Lines 1431–1460. Retain provider selection and the existing strict executable readiness check. [process](https://nodejs.org/docs/latest-v24.x/api/process.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 1461–1495. Keep the parent environment separate from child launch settings. [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html), [process](https://nodejs.org/docs/latest-v24.x/api/process.html).
- Lines 1496–1544. Review legacy environment handling as source only. Do not use account material in tests. [privacy](https://opentelemetry.io/docs/security/handling-sensitive-data/), [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html).
- Lines 1545–1585. Compute the remaining local deadline using a monotonic clock. [perf](https://nodejs.org/docs/latest-v24.x/api/perf_hooks.html), [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 1586–1622. Determine the runtime root and preserve graph restrictions across installed locations. [path](https://nodejs.org/docs/latest-v24.x/api/path.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 1623–1677. Keep each route’s ordered provider choices, including the single-route cases. [breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker), [env](https://nodejs.org/docs/latest-v24.x/api/environment_variables.html).
- Lines 1678–1706. Create run-specific paths and load prior workspace context before launch. [breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 1707–1739. Aggregate only validated counters and consistent provenance. [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite), [rtk](https://github.com/rtk-ai/rtk).
- Lines 1740–1786. Check time before launch and preserve the pinned runtime choice. [timer](https://nodejs.org/docs/latest-v24.x/api/timers.html), [open](https://opencode.ai/docs/cli/).
- Lines 1787–1824. Require one graph source and keep tool declarations unambiguous. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), [open](https://opencode.ai/docs/cli/).
- Lines 1825–1861. Retain provider-specific prompt transport and private metrics setup. [buf](https://nodejs.org/docs/latest-v24.x/api/buffer.html), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 1862–1909. Bound optional tool discovery and keep hook receipts tied to the selected runtime. [rtk](https://github.com/rtk-ai/rtk), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 1910–1950. Stop all fallbacks if the captured stream may be incomplete. [perf](https://nodejs.org/docs/latest-v24.x/api/perf_hooks.html), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 1951–1987. Isolate optional receipt collection from acceptance and retry logic. [rtk](https://github.com/rtk-ai/rtk), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 1988–2015. Separate native estimates from provider usage. Replay is unsafe after reported actions. [rtk](https://github.com/rtk-ai/rtk), [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 2016–2058. Require a successful exit and nonempty final reply before recording success. [codex](https://developers.openai.com/codex/noninteractive/), [breaker](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker).
- Lines 2059–2099. Require a successful HTTP response before reading fallback content. No live paid call was made. [ds](https://api-docs.deepseek.com/api/create-chat-completion), [http](https://www.rfc-editor.org/rfc/rfc9110), [abort](https://nodejs.org/docs/latest-v24.x/api/globals.html).
- Lines 2100–2143. Collect revision and bounded metrics without substituting them for the attempt status. [git](https://git-scm.com/docs/git-diff), [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 2144–2173. Record the adapter digest, execution outcome and scoped counters. [crypto](https://nodejs.org/docs/latest-v24.x/api/crypto.html), [trace](https://www.w3.org/TR/trace-context/).
- Lines 2174–2191. Keep telemetry receipts optional and signal unsuccessful attempts on stderr. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [lang](https://langfuse.com/docs/opentelemetry/get-started).
- Lines 2192–2212. Publish one JSON reply and set exitCode to allow pending stdout writes to complete. [process](https://nodejs.org/docs/latest-v24.x/api/process.html), [json](https://www.rfc-editor.org/rfc/rfc8259).

### bin/fleet-cr-sync.ts

- Lines 1093–1105. Preserve operator files with exclusive creation and honor preview mode. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [path](https://nodejs.org/docs/latest-v24.x/api/path.html).
- Lines 1106–1120. Preserve source line numbers while clearing padding on type-only lines. Keep whitespace that already belonged to the source. [module](https://nodejs.org/docs/latest-v24.x/api/module.html), [ts](https://nodejs.org/docs/latest-v24.x/api/typescript.html).

- Lines 1121–1133. Keep the Node launcher consistent with the emitted filename. [ts](https://nodejs.org/docs/latest-v24.x/api/typescript.html), [process](https://nodejs.org/docs/latest-v24.x/api/process.html).
- Lines 1134–1169. Preserve the opt-in legacy capture scope and include adjacent journal storage. [module](https://nodejs.org/docs/latest-v24.x/api/module.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).

### tests/fleet-cr-sync.test.mjs

- Lines 232–244. Exercise the real generator in an isolated checkout twice and compare the emitted bytes with the tracked plugin. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [module](https://nodejs.org/docs/latest-v24.x/api/module.html).

### tests/fleet-replies.test.mjs

- Lines 1–18. Verify line-preserving type erasure and the runtime shebang. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [module](https://nodejs.org/docs/latest-v24.x/api/module.html), [ts](https://nodejs.org/docs/latest-v24.x/api/typescript.html).
- Lines 19–31. Exercise split multibyte words, whitespace and a record at the maximum CRLF boundary. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [ndjson](https://jsonlines.org/), [buf](https://nodejs.org/docs/latest-v24.x/api/buffer.html).
- Lines 32–45. Exercise excessive record counts, excessive bytes, capped diagnostics and invalid UTF-8. [stream](https://nodejs.org/docs/latest-v24.x/api/stream.html), [buf](https://nodejs.org/docs/latest-v24.x/api/buffer.html), [util](https://nodejs.org/docs/latest-v24.x/api/util.html).
- Lines 46–58. Separate tool start, tool completion, malformed JSON and unsuccessful structured results. [codex](https://developers.openai.com/codex/noninteractive/), [json](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 59–77. Launch both adapters in isolated homes with local executable fixtures and a finite timeout. [child](https://nodejs.org/docs/latest-v24.x/api/child_process.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 78–94. Require one call for uncertain activity and preserve successful output during stderr overflow. [process](https://nodejs.org/docs/latest-v24.x/api/process.html), [buf](https://nodejs.org/docs/latest-v24.x/api/buffer.html), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).

## Verification scope

The checks cover the Node adapter and generated copy. The existing Python adapter was exercised by its regression suite. No live model calls, real credentials, machine configuration changes or published artifacts were required. Provider model names and agy event shapes are deployment-specific observations.
