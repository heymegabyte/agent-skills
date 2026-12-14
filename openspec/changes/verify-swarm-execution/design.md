# Scheduler boundaries

**Architect Role:** assigned

## Context

At revision 419eb890 the scheduler polls cancellation before worktree creation. The final digest read can outlive that decision.

## Goals

Prevent new operations after observed cancellation. Preserve a completed integration if cancellation arrives after the adapter has begun merging.

## Decisions

- Use [Node signal composition and abort checks](https://nodejs.org/api/globals.html#static-method-abortsignalanysignals) to combine caller and scheduler cancellation without permanent forwarding listeners.
- Check cancellation at dispatch boundaries since [child process cancellation](https://nodejs.org/api/child_process.html#child_processspawncommand-args-options) applies only to processes receiving the signal.
- Validate attempt counts as [safe integers](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger) before using them as loop bounds.
- Keep branch leases inside the existing character subset and apply [Git branch format constraints](https://git-scm.com/docs/git-check-ref-format).
- Enforce the local bounded-work rule for each fallback. Retain the existing allowance for approved frontier retries on bounded work.
- Group temporary checkouts under a unique root and remove it with a [Node test teardown hook](https://nodejs.org/api/test.html#afterfn-options), including fixtures without individual cleanup.

## Review coverage at 419eb890

- bin/swarm-execution-kernel.ts lines 1–206 cover contracts, assignments and paths. Lines 207–336 cover validation and processes, 337–457 adapters, 458–586 compilation and 587–805 queues and execution.
- tests/swarm-execution-kernel.test.ts lines 1–115 cover fixtures and validation, 116–244 worktrees and routing, 245–513 scheduling and retries, 514–723 processes and review, 724–835 dependency and readiness checks.
