# Design

**Architect:** Codex
**Architect Role:** assigned

Use the shared checkout verifier on both sides, including rollback slots where status checks are intentionally skipped. Require Git's common directory to be the local .git directory. Inspect its worktrees entries directly so missing, locked, damaged and detached registrations all count. Allow an absent or empty directory. Reject symlinks, malformed directories and inspection errors. Do not traverse linked worktrees or expose their names.

Recheck both participants under the existing switch lock immediately before exchange. Retain post-exchange verification and reversal. The fleet lock does not serialize Git or outside writers. The operator must quiesce those writers before a real switch. A blocked operation requires owner reconciliation. Never auto-prune. Roll back this code change by reversing its patch while switches remain held.

Test with disposable real Git repositories. Simulate the Linux boundary on macOS for refusal and control tests. Keep the native Linux atomic integration test. Local verification cannot authorize activation.
