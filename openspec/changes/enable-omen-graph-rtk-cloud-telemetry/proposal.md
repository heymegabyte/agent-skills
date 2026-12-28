# Deliver OMEN graph worker RTK telemetry to Langfuse Cloud

## Problem

The persistent OMEN OpenCode graph gateway is active. Its scheduler canary
`4f3e6640-7ba7-41d5-b3f0-732bc1840499` exited zero on LiteLLM DeepSeek V4
Pro. The retained worker compute record reports 12 Bash events, five confirmed
eligible commands, zero missing receipts, and zero native truncations. RTK
1.2.1 reduced 93,754 observed bytes to 5,274 in 437 ms of presentation time.
The provider returned usage on all 13 observed steps, including 91,392
cache-read tokens. This is aggregate usage for a single run.

The matching delivery receipt for trace `dc8059fcbf18c0dbaa600a21acdbea4d`
records local storage, no delivery attempt, and no HTTP status. The active
gateway process exposes no Langfuse environment variable names. The scheduled
canary supplies native coverage for this dedicated profile and leaves Cloud
delivery unverified.

## Scope and acceptance

Priority is high because scheduled worker coverage must be observable in the
existing US Langfuse Cloud project. The gateway change owner must identify the
approved project-bound credential source and reuse the existing sanitized
telemetry adapter. This depends on the dedicated OMEN service and the shared
Langfuse credential and spool contracts. Preserve the service isolation,
LiteLLM route, and task permissions.

- Compare the approved OMEN service credential and egress paths with the
  existing Cloud-integrated fleet gateway without exposing credential values.
- Qualify only the allowlisted counters and provenance for delivery. Verify
  that commands, raw output, workspace paths, and credentials stay private.
- Run one admitted scheduler canary, match its retained receipt to a US Cloud
  observation, and demonstrate rollback for the dedicated service.

## Verify the delivery boundary

OMEN received HTTP 200 from the public US Langfuse Cloud health endpoint.
The active service has no systemd private network or IP access filter
configured. Its host broker lookup did not resolve either Langfuse key.
The deployed worker delivery code attempts OTLP only after both keys
resolve. This identifies credential resolution as the current delivery
gate.

An authenticated US Cloud V2 observations lookup from the Mac returned
one observation for the existing workstation control trace and zero for
the OMEN receipt trace. Both queries returned HTTP 200 under the same
project credentials. The OMEN receipt remains available for verification
after the approved service credential binding is established.

The shared gateway now removes both Langfuse key variables from the child
CLI environment before launch. The parent uploader retains them. An
isolated strict OpenCode process verified that neither key reached the
worker while the gateway still attempted its mocked Cloud request. This
qualifies the environment boundary for a later dedicated service binding.

## Stage the credential boundary on OMEN

The active runtime copies of `cli.mjs` and `cli.ts` matched the
`cde7a09e` Git digests. The delta between that source and `accb6159`
for the runtime adapter and its worker launcher consists only of the
Langfuse worker-environment change in the two adapter files. Both
candidate files were staged in OMEN's owner-only
`rtk-langfuse-accb6159.7q75WT` directory next to the runtime. The host
verified both baseline and candidate digests and checked syntax with
its installed Node 26.13.0. The TypeScript syntax probe used an ESM
`.mts` copy. An isolated rollback restored both baseline digests.

The running gateway still uses the baseline. Keep the staged pair as
the candidate for the dedicated service rollout. The runtime-level
environment check covers normal child inheritance. Verify the approved
credential boundary independently of that check before binding live
project keys, including the worker's access to the credential source.

## Backfill the retained run to US Cloud

A one-time export from the Mac used the existing US project credential broker,
the retained run's original trace identity, and Langfuse's OTLP v4 endpoint.
An authenticated preflight found zero observations for that identity. One
request returned HTTP 200 with zero rejected spans. The V2 observations API
then returned exactly one row, `dc8059fcbf18c0db`, for trace
`dc8059fcbf18c0dbaa600a21acdbea4d`.

The row identifies the dedicated OMEN profile and the original run and is
explicitly marked `historical_backfill`. It matched all seven RTK counters,
all eight provider usage counters, the policy digest, and the RTK version.
The export excluded command text, raw output, workspace paths, and credentials.
Cloud readback confirmed empty input and output. This verifies the historical
receipt in the Cloud project. Automatic delivery from the OMEN service
remains open.

[Langfuse v4 API reference](https://api.reference.langfuse.com/)

## Verify credential visibility on the host

OMEN's active gateway and the host probe ran as UID 1000. The service reports
`PrivateUsers=no`, `PrivateMounts=no`, `ProtectProc=default`, and
`ProcSubset=all`. A disposable same-UID process read a synthetic marker from
a peer process's environment and from a mode-0600 fixture file. The probe
used no project keys and was removed after the check.

OMEN's existing Bubblewrap binary successfully created a private PID
namespace. This hid the test peer environment while leaving its synthetic
credential file readable. Adding a private mount over the fixture directory
hid both paths. These results explain why stripping inherited keys alone
does not establish a credential boundary. For scheduler rollout, validate
that an approved exporter or service isolation keeps Cloud credentials outside
worker access while preserving the existing graph, relay, and recovery paths.

## Qualify the existing OMEN spool consumer

OMEN already has an enabled `langfuse-spool-drain.timer`. Its installed
client still uses the legacy ingestion endpoint. The shared OMEN skills
checkout carries local changes, so the compatibility test used a
disposable home, the current published client, and the installed Mac
spool helper. It supplied no credentials and used one synthetic legacy
queue row.

With OMEN's default Node 26.13.0 trust configuration, the helper
reported a fetch failure. Repeating the same probe with
`NODE_OPTIONS=--use-system-ca` returned HTTP 200 from US Cloud. The
helper reported `credentials_unavailable` and zero replays, and the
synthetic legacy file stayed byte-identical in both cases. The probe
left the existing timer and checkout untouched. A future consumer
activation must retain system CA trust and use a project-bound queue.

The existing OMEN timer now invokes an owner-only OTLP v4 bundle under
`~/.local/share/emdash-langfuse/otlp-v4-a548a75b.r9p38x`. The client is
the exact Git blob at `a548a75b` and the helper differs from the verified
Mac helper only in resolving the client alongside itself. The service
drop-in sets the US Cloud origin and Node system CA trust. The original
unit, timer, helper, and shared checkout remain available. Removing
`50-emdash-cloud-otlp.conf` from the service drop-in directory and
running a user daemon reload reselects the original consumer.

An invocation through the actual oneshot unit returned healthy, zero
replays, and `credentials_unavailable`. The timer remained active.
This verifies the installed consumer's transport. Authenticated replay
and a fresh gateway receipt remain open.

The timer subsequently triggered the upgraded service automatically at
08:38:34 EST. Its own journal entry at 08:38:36 recorded HTTP 200 from
US Cloud, zero replays, and `credentials_unavailable`. The service
reported exit status zero. This proves periodic transport checks run
under the installed unit.

## Check separate Unix ownership

An isolated OMEN probe used a root-owned mode-0600 synthetic key and a
short-lived root process carrying the same synthetic value. Under the
worker UID, direct reads of both the file and the process environment
returned permission denied. The temporary file and process were removed.

The OMEN operator login uses the same UID as the gateway and has
noninteractive sudo access. Ordinary Unix ownership alone therefore
does not establish worker isolation. A consumer on the existing
credentialed host can keep project keys out of OMEN. Any OMEN-local
exporter must independently demonstrate that model-issued tools cannot
reach its credential store or gain its Unix privileges. No live key was
copied for this probe.

The read-only `control-plane/rtk-opencode-graph-receipt.py` projects one
selected OMEN run into the existing trace identity, RTK counters,
provider usage and provenance. It checks private file ownership,
matches compute and delivery artifacts by attempt timestamp, and
rejects inconsistent counters and symbolic links. It does not read
project credentials.

A direct invocation on OMEN projected the scheduled canary with
93,754 raw and 5,274 presented bytes and all eight provider counters.
An isolated negative probe rejected inconsistent counters and a
symbolic-link input. Synthetic private fields were omitted. The
reader is a prerequisite for pulling sanitized data from the
credentialed host. Automatic selection and delivery are still open.

The reader now supports bounded discovery with `--since-ns`.
It selects private consumed-admission markers and their completed
delivery pairs, with an inclusive cutoff on delivery-file mtime.
Using mtime allows later completion to surface even when the run
started before a collector's watermark. A collector must overlap
its reads and use the original trace identity for duplicate checks.

On OMEN, the scheduled canary was selected at exactly its delivery
mtime and excluded one nanosecond later. A local control omitted
an unconsumed run and rejected a symbolic-link marker. This verifies
selection independently of Cloud submission.

The credentialed collector `control-plane/rtk-opencode-graph-cloud.py`
pulls only projected records over the existing OMEN SSH route. It
revalidates the counters and sends them to US Cloud OTLP v4, preserving
the original trace identity. Before posting it queries Cloud. Its
private SQLite ledger records an attempt before the request, so a
timeout or delayed readback cannot trigger a second POST.

A real check-only run selected the historical OMEN canary and found its
existing Cloud observation. No POST was made. A local transport
fixture verified one POST while Cloud readback was still empty,
followed by a pending state on the second invocation. The request
excluded a synthetic private field. Periodic installation and a fresh
scheduled observation are still open.

## Activate the credentialed Mac collector

The Mac loaded `space.megabyte.omen-rtk-cloud` as a separate user
LaunchAgent, with a 300-second interval and a 72-hour overlapping
lookback. The deployed collector and reader are under the owner-only
`~/.local/share/emdash-omen-rtk-cloud/runtime-2wus5n7_` directory.
The LaunchAgent uses the existing Mac broker and leaves the existing
Langfuse spool drainer on its 300-second interval.

The first ordinary launchd invocation exited zero. It selected the
historical canary and found its existing Cloud observation, with no
submission. Its stderr was empty. Rollback consists of booting out
this LaunchAgent and removing its separate plist while retaining the
submission ledger. A newly admitted scheduler receipt still needs a
verified Cloud join through this periodic service.

## Verify a fresh scheduler receipt in Cloud

The persistent OMEN scheduler admitted and completed read-only canary
`221c2514-a121-4428-a28f-a15c1f55521f` at exit zero. The disposable Git
checkout stayed clean. Its native receipt reported two Bash callbacks,
one confirmed eligible command, zero missing receipts and zero native
truncations. The eligible search presented 1,506 of 22,323 raw bytes.

A non-replacing kickstart of the installed Mac LaunchAgent exited zero.
The collector selected two records, skipped the existing historical
observation and submitted the fresh receipt once. An initial Cloud
readback timed out. A subsequent independent V2 observations query
returned exactly one match, observation `6102e80001767123` for trace
`6102e80001767123df4eeeb4f5493bb6`. Its RTK counters, provider usage,
policy digest and RTK version matched the retained receipt. Input and
output were null. The source records and credential boundary stayed
on their respective hosts. The recurring service remains enabled.

The next invocation occurred through the LaunchAgent's existing interval,
without a kickstart. Launchd run 3 exited zero and logged
`{"selected": 2, "already_present": 2}`. The private submission ledger
contained exactly one claimed trace, the fresh scheduler canary.
The regression suite also exercises an ambiguous POST timeout and
confirms that a subsequent readback check does not issue a second POST.

## Collector timestamp and broker compatibility

The installed OMEN collector now uses the published short-suffix
receipt reader and a 25-second bound per credential lookup from
`1a25887e`. The previous invocation failed at its eight-second
broker limit. A bounded diagnostic retrieved the public key after
14.47 seconds and the secret key after 3.21 seconds, without exposing
either value. The upgraded LaunchAgent exited zero. It selected the
two retained OMEN receipts and skipped both existing Cloud
observations. Its previous runtime and LaunchAgent file remain
available for rollback. The Codex LaunchAgent also received the
revised broker limit without replacing its Ubuntu reader.
