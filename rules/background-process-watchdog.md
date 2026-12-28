---
last_reviewed: 2026-11-22
superseded_by: null
name: "background-process-watchdog"
priority: 1
pack: "core"
triggers:
  - "background process"
  - "long-running command"
  - "TimeoutError"
  - "dev server"
  - "test runner"
paths:
  - "*"
---

# Background Process Watchdog

Supervise every process started in the background. Never leave a yielded terminal, dev server,
browser, test runner, deploy watcher, or agent launcher unattended until the end of the turn.

## Required supervision loop

0. Start a recurring watchdog mechanism alongside each long-running background process. It may be a
   session-aware monitor, bounded timer, scheduler heartbeat, or supervisor loop, but it must run
   independently of manual terminal inspection and wake at least every 30 seconds until the tracked
   process is reconciled. The watchdog must retain exact process ownership and last-progress state.
1. Record the root PID or tool session ID, command, working directory, start time, expected progress
   signal, and cleanup method when launching the process.
2. Poll the process and its recent output at least every 30 seconds while it is expected to make
   progress. Prefer the tool's session-aware wait/poll operation; otherwise inspect the exact PID,
   descendants, elapsed time, state, ports, and bounded log tail.
3. Treat `TimeoutError`, an expired command deadline, repeated identical output, no expected progress
   signal, or a non-responsive health check as a stall signal. Diagnose immediately; do not start a
   duplicate process on another port while the original remains alive.
4. Allow at most 60 seconds after the first stall signal for useful progress. If none occurs, send
   the process's normal interrupt/termination signal, wait up to 10 seconds, then force-stop only the
   verified surviving owned PIDs. Never use broad name-based kills or terminate unrelated processes.
5. Verify the root and descendants exited, owned ports were released, and temporary browser/server
   resources were cleaned up. Read the complete error, fix the cause, and restart once with a bounded
   deadline when continuation is still useful.
6. Before the final response, reconcile every tracked background process as `completed`, `stopped`,
   or `intentionally retained` with its reason. The default is to stop local development and test
   processes started during the turn.

## Timeout handling

- A `TimeoutError` is a failure signal, not a passive terminal state. Capture the failing operation,
  last progress timestamp, process tree, and relevant output immediately.
- The watchdog must react to a detected `TimeoutError` on its next check without waiting for another
  manual observation or a second timeout.
- Do not wait more than one minute hoping a timed-out process recovers. Stop it and address the root
  cause: blocked I/O, stale browser context, orphaned child, port collision, missing dependency,
  incorrect wait condition, or an unrealistic command deadline.
- Bound every background wait. Communicate a short user-facing progress update before any additional
  wait that could carry work beyond 60 seconds.

## Safe cleanup

- Resolve exact ownership from the recorded PID/session and working directory before signaling.
- Prefer graceful interrupt, then termination, then force only after the grace period.
- If a process group contains an interactive shell or unrelated work, signal only the verified owned
  root and descendants rather than the whole group.
- Preserve logs and failure evidence needed for diagnosis; cleanup must not erase user data.

Cross-links: `[[kill-switch-covenant]]` · `[[error-recovery]]` · `[[monitor-orchestration]]` · `[[agent-resilience-discipline]]`
