# Retain incomplete fleet completion evidence safely

The GitLink recurring workflow completed its provider fallback without
a structured completion report. A retained Megabyte worktree separately
proposed writing the report before the first long operation. The shared
runner currently treats the presence of a valid report as part of its
publication gate. Introduce an explicit in-progress report state so
workers can checkpoint without satisfying that gate.

The fleet wrapper owner will validate the state, retain incomplete
evidence, and reject publication whenever the worker leaves the
checkpoint incomplete. Existing terminal report producers remain valid.
The regression must prove that a zero-exit worker with a clean commit
and an incomplete report cannot advance the remote. No product caller
pin changes in this change.

The non-graph prompt now asks for an early report with
`completionState: in_progress`. The runner validates and retains the
state in its artifact and explicitly blocks publication until a final
report is written. The regression commits a fixture change, leaves an
in-progress report, and verifies the worker's exit zero cannot move the
test origin's main branch. Legacy reports without the field retain their
existing behavior.
