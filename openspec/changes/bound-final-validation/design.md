## Decisions

- One owner integrates runner, tests and guidance. The same deadline includes both Git reads and every check.
- Use [asynchronous child processes](https://nodejs.org/api/child_process.html) and a [monotonic clock](https://nodejs.org/api/perf_hooks.html). Synchronous timeout handling can wait for a child that handles termination.
- Limit [group signals](https://man7.org/linux/man-pages/man2/kill.2.html) to a group created for this check. Windows cleanup covers the immediate child. Detached descendants can escape a group.
- Compare the detector report with the target manifest. An omitted installation root leaves installed coverage explicitly unknown.
- [Verify HEAD](https://git-scm.com/docs/git-rev-parse) again before success. This detects revision changes between reads, without establishing a clean tree or excluding transient changes.
- Respect the active host's lifecycle. Local iteration limits cannot stop a separate persistent goal.

## Verification

Run isolated command fixtures including a resistant child, signal interruption, incomplete findings and revision drift. Then run the actual validation sequence and catalog checks.
