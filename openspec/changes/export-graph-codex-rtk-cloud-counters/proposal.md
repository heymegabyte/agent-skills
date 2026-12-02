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
