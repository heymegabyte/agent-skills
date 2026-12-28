# Export RTK counters from the dedicated Codex graph gateway

## Problem

The dedicated Ubuntu graph gateway's live Codex canary verified exact RTK
recall, but compute run `3d3de54c-8602-44cb-8eb7-1bf166e11042` had
provider usage and no RTK counters or delivery receipt. A service-only
override enabled RTK and selected US Langfuse Cloud. Follow-up
`d0f2ed52-83b0-4da1-8ae5-9731d7422c55` passed the scheduler in 99.49
seconds and preserved the disposable remote, yet produced the same
telemetry gap.

The worker starts with Bubblewrap's cleared environment. The graph
launcher passes the RTK enable flag only to strict OpenCode and Claude
workers. The Codex graph worker already uses explicit RTK from its
qualified profile. Its in-worker CLI needs accounting enabled for the
existing Codex event classifier. Provider access remains restricted to
the existing relay.

## Scope and ownership

The RTK integration owner owns the graph Codex accounting and host
export change through verification. This is high priority for the
measurement requirement. It depends on the qualified combined Codex
profile, the graph worker admission boundary, and the existing numeric
Langfuse allowlist and delivery journal. Keep accounting per run. Have a
trusted host process export the bounded counters from the admitted,
completed run. Keep Cloud credentials and network access outside the
worker, and preserve the subscription route, admission rules, and
completion behavior.

## Acceptance

- A live graph Codex run exports observed eligible and exact-output counts
  separately from provider usage. Missing fields remain unknown.
- The worker emits no raw command, payload, filesystem path, or credential
  to Cloud. It retains the existing provider-only network boundary.
- The host checks receipt ownership and run binding, and retries
  ambiguous deliveries without duplicate Cloud observations.
- A disposable provider-backed canary matches the host counters with the
  US Langfuse Cloud observation by trace ID. Exact recall and repository
  integrity pass in the same run.
- Deploy only after the disposable gateway passes. Verify authenticated
  persistent gateway health and retain a rollback path.

## Disposable runtime evidence

The candidate at `1e90208a` ran through a disposable Ubuntu gateway with
the existing Codex subscription and provider relay. Run
`6dd3acc2-ff88-4916-89fa-d80a4f7c228e` recorded 19 native command
completions, including one explicit eligible search, five exact-output
commands, two failed or declined, and 11 unknown. All five native
canary observations passed, including full recall. The scheduler
rejected completion evidence, so the run does not qualify for Cloud
delivery evidence. The next canary explicitly limits the report to
the four fixture checks.

The host receipt projector verifies the consumed admission, matches its
graph receipt, and selects only bounded Codex counters from the paired
private compute and delivery files. Its regression test rejects a
foreign graph binding and verifies that free-form diagnostics are
excluded.

## Verified disposable Cloud delivery

Provider-backed run `c685617d-1a09-4a0b-ae25-463f7469eaf5` passed the
disposable Ubuntu scheduler in 84.6 seconds. The host graph receipt
matched, the remote retained its seed commit, and the graph index was
removed. The native full-recall hash matched all 12,555 original bytes
(`38b71873951d70cabf41b4505c85d8f91598613e780fd7b89aeac02cafd0573f`).

With the standard private umask, the host projector matched the admission
and terminal records and emitted only counters. One of ten native shell
completions was explicitly eligible and one was exact-output. A
credentialed Mac invocation of the published collector at `2e69e742`
submitted the receipt once. The independent US Langfuse Cloud readback
found exactly one observation, `a647a877a46b3e6a`, on trace
`a647a877a46b3e6aea366615118fdce1`. All six command counters and five
provider usage fields matched. Persistent runtime deployment and
recurring collection remain open.

## Persistent runtime and scheduled collection

The idle dedicated Ubuntu graph gateway switched to the verified
32-file runtime `45018a9e3ae7f4b7d7197f22b44940c7bb861094`. The
harness, plugin path and service environment all selected that revision.
Authenticated health passed on PID 3138620, and the relay and general
gateway retained their PIDs. The previous three configuration files
remain in the private `rtk-accounting-rollback.7aRjrN` directory.

Live scheduler canary `b67ad7e2-cea2-4fad-a4be-28af071c8965` passed
in 101.28 seconds with no disposable remote changes. Its report
matched the independent 12,555-byte full-recall SHA-256
`3032ccf87c8a87028bb0d121d6d2cdcc8559b2f790a0fe1d8d7b00cd13230663`.
The host terminal receipt and graph binding matched. The projector
observed 17 completed shell commands, one explicit eligible search,
one exact-output command, two failed or declined, and 13 unknown.

The Mac loaded `space.megabyte.codex-rtk-cloud` using the published
collector revision `41634509`, with a 300-second interval and a
72-hour overlapping window. Its first launchd invocation exited zero
and submitted the fresh persistent receipt once. US Langfuse Cloud
observation `4563d818860dbc85` independently matched all six command
counters and five provider usage values. The exporter uses the
existing credential broker on the Mac. Rollback is to unload this
LaunchAgent while retaining its private submission ledger.

The next invocation came from the configured 300-second interval.
Launchd showed run 2 with exit code zero and empty stderr. The collector
reported one already-present observation, and the ledger still had one
claim for the persistent trace. The two total ledger claims correspond
to the disposable and persistent canaries.

## Scoped Codex command accounting

The retained Mac Codex OSS 1.3.0 canary completed one explicit RTK
search. The collector initially counted it as unknown because the
invocation used a workspace-local executable and literal run-private
RTK database and tee assignments. The classifier now recognizes that
prefix while still requiring the underlying command to match the
existing eligible corpus. A replay of the native transcript counted
one completed event and one explicit eligible command, with no
unknowns. Pipeline, command substitution, and unrelated environment
assignment controls remain unknown. This improves command observation
only and does not infer executable provenance from its spelling.

The coverage doctor can read the saved `codex exec --json` stream with
`--codex-events-file`. It reuses the existing private-file and size
checks and labels the evidence by its source format. The Mac candidate
canary returned one explicit eligible event alongside the installed
Codex 0.172.0 automatic boundary classification.

The persistent 1.3.0 run recorded native estimates and collector
provenance in its private compute receipt. The host projection and
Cloud encoder now retain both when present. Replay of run
`37147b96-2f8e-4248-9913-ab20fa54cc40` joined the host admission and
terminal evidence and serialized all six native estimates, the
canonical policy digest, and RTK version 1.3.0. Provider usage
remains a separate attribute family. The replay did not submit a
duplicate observation. Deployment and fresh Cloud readback of the
new fields remain open.

The first fresh persistent run after collector activation,
`0ddcb8ac-02b1-4b26-9dfe-3b4c04e5e844`, passed the scheduler with
byte-exact full recall. Its paired files used an 18-digit attempt
name. The gateway concatenates a millisecond timestamp and a
random decimal suffix without padding. The former reader required
exactly 19 digits and silently skipped the completed run during
discovery. Both graph readers now preserve the exact paired names
and pad only the suffix for the Cloud timestamp. The regression
covers the shorter name and normalized timestamp.

The Mac LaunchAgent activated collector revision `3a3c5f8d` with the
matching Ubuntu reader. Its first run skipped the two existing
observations and submitted the recovered persistent receipt once.
US Langfuse Cloud observation `7ea9a620e41c240a` independently matched
all 19 fields across command observations, provider usage, native RTK
estimates, and collector provenance. The previous plist and runtimes
remain available for rollback. No second scheduler run was needed.
