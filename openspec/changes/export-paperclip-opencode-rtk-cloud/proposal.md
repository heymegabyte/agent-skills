# Export registered Paperclip OpenCode RTK receipts to Langfuse Cloud

The Codex integrator owns this high-priority change. The native OpenCode
worker canary `352f8ed8-5daf-49f0-8ec7-93efcd0290b9` has a terminal
Paperclip log, one eligible filtered result, four provider-usage records
and a verified recovery artifact. The installed Paperclip OpenCode
adapter and server have no RTK receipt exporter. The standalone Langfuse
MCP creates a new observation identity and cannot correlate this native
run. Cloud delivery for this path remains unverified.

Extend the existing Cloud collection path to accept digest-verified
terminal OpenCode logs with their Paperclip run IDs. Reuse the bounded
native parser in `control-plane/rtk-metrics.py` and the delivery and
deduplication approach in `control-plane/rtk-opencode-graph-cloud.py`.
Keep the registered provider route, permissions, budgets and scheduling.

## Acceptance

- Match a terminal record to its owned local log, byte count and SHA-256.
  Skip pending, mismatched, oversized and unreadable logs.
- Send allowlisted counters and the correlated run ID to Langfuse US Cloud.
  Preserve observed usage separately from byte-derived estimates. Keep
  prompt text, commands, raw output, paths and credentials out of the export.
- Replay the verified portfolio canary against the Cloud delivery path.
  Read back matching counts and provider usage. Repeat the export and
  verify that it does not create an additional observation.
- Keep retirement and rollback within the current collector deployment and
  journal retention rules.

## Verified canary replay

The registered worker's terminal record and retained log matched before
projection. The credentialed workstation accepted the sanitized JSON on
stdin via `rtk-opencode-graph-cloud.py --paperclip-receipt`. The
`--check-only` preflight selected one receipt. The delivery submitted
one OTLP v4 span, and US Langfuse Cloud returned exactly one observation,
`7f3084e2a9aa4e78`, for trace `7f3084e2a9aa4e782185101a487ac139`.

Readback matched the original Paperclip run ID, all seven RTK counters
and all eight provider-usage fields. A replay while Cloud indexing was
pending did not resubmit. After readback, a repeat reported
`already_present: 1` and submitted no span. The observation used the
registered route label and did not assert an RTK version or policy
digest absent from the retained receipt. Recurring terminal-run collection
remains a separate deployment step.

The reader accepts `--lookback-hours` for bounded terminal-run selection
on Ubuntu. It selects finalized, uncompressed local logs for the approved
LiteLLM DeepSeek V4 Pro OpenCode registration scope and reports skipped
receipts. The Cloud sender accepts the resulting object via
`--paperclip-batch` and shares deduplication state with single-run replay.
A four-hour production read selected 17 sanitized receipts, including
the registered canary, and skipped one record. The scheduled invocation
has yet to be installed.

## Recurring collector deployment

The existing Mac `space.megabyte.omen-rtk-cloud` LaunchAgent now invokes
the combined collector from `7e03cc88`. Its five-minute interval and
72-hour OMEN lookback were preserved. The Paperclip branch uses a
four-hour lookback against the Ubuntu reader staged at the same revision.
The earlier LaunchAgent and runtime are retained. The plist rollback copy
is `previous-launch-agent.plist` in the new private runtime directory.

The launch-on-load invocation exited zero. The OMEN branch recognized
both existing observations. The Paperclip branch found the earlier
canary, submitted 16 new observations from the 17 selected receipts,
and skipped one record. A separate check-only Cloud readback found all
17 observations.

Launchd's first interval-triggered invocation completed without a
kickstart. Its run count advanced from one to two and its exit code was
zero. The OMEN branch found both observations and the Paperclip branch
found all 17 already present, with one record skipped and no submissions.
This establishes recurring collection and duplicate suppression for the
deployed Ubuntu Paperclip route scope.

The selection allowlist now also accepts the registered LiteLLM DeepSeek
Flash route and direct DeepSeek Chat fallback. Both use the same verified
log path and retain their configured route label in Cloud. A 72-hour
production projection returned 23 V4 Pro receipts. No retained Bash
receipt from the other two routes qualified in that window. The sender
contract tests both additional route labels and rejects unknown routes.

Runs with provider usage and zero Bash events now retain explicit zero
command counters. A 72-hour projection then found 30 direct DeepSeek
Chat receipts, seven LiteLLM Flash receipts and 30 LiteLLM V4 Pro
receipts. Five records were skipped. The direct and Flash cohorts had
zero Bash events. A bounded replay exported one actual terminal run
from each route. US Langfuse Cloud returned one observation per run:
`801f50a7c23bbe8c` for direct Chat and `342a1f7366c3cce8` for LiteLLM
Flash. Each matched the run ID, configured route, seven RTK counters
and eight provider-usage fields. These demonstrate delivery and observed
zero command counts. Eligible filtering on these routes remains open.

## Deployed route expansion and zero-Bash receipts

The LaunchAgent now uses workstation collector `3c1de396` and Ubuntu
reader `b04df382`, retaining the five-minute interval, credential
broker and deduplication database. The earlier plist for the reader
change is `previous-paperclip-reader-b04df382.plist` in the current
private runtime directory.

The upgraded launch-on-load invocation exited zero. OMEN found both
observations already present. Paperclip selected 18 records, skipped
zero, recognized 17 observations and submitted one. Cloud readback
matched observation `a203dbfd4034591b` to Paperclip run
`ef28e5f8-9948-4124-8adb-d8d33e5c9c00` and confirmed zero Bash events.

Four interval invocations followed startup on the upgraded reader. The
latest exited zero, recognized both OMEN observations and all 17
selected Paperclip observations, and reported zero skips or submissions.
A subsequent read-only database query found no terminal row for canary
`352f8ed8-5daf-49f0-8ec7-93efcd0290b9`. Its retained log still matched
the previously verified SHA-256, and its Cloud observation remained
readable. The collector requires the authoritative terminal row for
selection and does not replay the remaining file by itself.

## Reassembled OpenCode stdout events

The prior parser attempted JSON decoding separately within every
Paperclip stdout chunk. A replay of the 30-log audit found one real
Bash event split across chunks in run
`2c2bcc8e-b87b-4f3a-a35c-e6983bf1c6dc`. The missed event carried an
unqualified receipt and 36,063 raw bytes. The revised parser reassembles
bounded stdout lines through chunk boundaries while keeping stderr
separate. The regression fixture splits both copies of its Bash event
and verifies deduplication and provider usage after reassembly.
The audited sample now has 461 Bash events, with no additional eligible
result. Previously exported observations remain historical readbacks
until individually reconciled.

The recurring Ubuntu reader now runs `9a0bc210`. Langfuse Cloud
observation `d755e0abc2d72d9e` retained the original count of 21 Bash
events. Following Langfuse's immutable-observation guidance, the
reconciliation attached score `f4f614f57d36e2e73879382727a8880b` with
the corrected count of 22 and all seven corrected counters in the
score comment. The v3 readback matched one score, its observation
binding, and the corrected counter object. The original observation
was preserved. Consumers of the historical raw span counters must
account for the attached correction.
[Langfuse data update guidance](https://langfuse.com/faq/all/tracing-data-updates)
