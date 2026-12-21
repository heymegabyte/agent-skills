## Recovery decisions

Before integration, a failed attempt can use its configured fallback after successful preservation. Once the adapter begins integration, an exception or a different source digest leaves the destination uncertain. Stop the attempt, preserve the checkout, block dependents and reconcile the target revision before a new run. A failed preservation also ends retries.

For a directly launched child, cancellation and timeout request termination. Escalate after one second if the child is still running. Wait for the close event so cleanup and diagnostic writes can finish. A zero exit during cancellation still fails. The adapter controls its direct child and does not claim process-tree isolation.

### bin/swarm-execution-kernel.ts

- Lines 1–150. Keep provider identity, source observations and integration results in distinct receipt fields. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 151–178. Preserve the assignment digest and trusted authority comparison. [nodejs.org](https://nodejs.org/api/crypto.html).
- Lines 179–206. Check repository and worktree boundaries before execution. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 207–269. Reject conflicting ownership and invalid dependencies before allocating work. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 270–311. Keep arguments separate and use the child close event to finish the receipt. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 312–356. Limit the termination change to the process adapter and retain isolated OpenCode execution. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 357–483. Check worktree selection and the captured source when preparing acceptance. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 484–577. Compile requirements, scenarios and task mappings from the submitted files. [raw.githubusercontent.com](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/cli.md).
- Lines 578–641. Preserve immutable task inputs and verified prerequisite identities. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 642–692. Check capacity and cancellation before launching a worker. [nodejs.org](https://nodejs.org/api/globals.html#class-abortsignal).
- Lines 693–725. Allow preflight fallback before any merge can start. [aws.amazon.com](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/).
- Lines 726–749. Require nonblank checkout, preparation and accepted source identifiers. [git-scm.com](https://git-scm.com/docs/git-update-ref).
- Lines 750–777. Check the last source observation under the integration lock. [git-scm.com](https://git-scm.com/docs/git-update-ref).
- Lines 778–801. Require reconciliation after uncertain integration even when attempts remain. [aws.amazon.com](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/).
- Lines 802–848. Retain cancellation and dependency blocking across the remaining queue. [nodejs.org](https://nodejs.org/api/globals.html#class-abortsignal).

### tests/swarm-execution-kernel.test.ts

- Lines 1–66. Clean up fixture roots and capture synthetic adapter operations. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 67–118. Keep assignment and compilation negative controls separate from scheduling. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 119–247. Exercise real worktrees and local wrapper selection. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 248–457. Verify frozen inputs, launch limits and independent waves. [nodejs.org](https://nodejs.org/api/globals.html#class-abortsignal).
- Lines 458–516. Preserve retry behavior for failed launches and block dependents on unresolved work. [aws.amazon.com](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/).
- Lines 517–593. Check review and source stability before central integration. [git-scm.com](https://git-scm.com/docs/git-update-ref).
- Lines 594–726. Exercise headless standard input, isolated profiles and argument boundaries. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 727–839. Check prerequisite ordering, ownership and provider cooldown. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 840–893. Test invalid leases and cancellation boundaries. [nodejs.org](https://nodejs.org/api/globals.html#class-abortsignal).
- Lines 894–917. Use two available attempts and count calls after a missing reply, source mismatch or preservation failure. [aws.amazon.com](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/).
- Lines 918–933. Reject blank digests at each observation point. [git-scm.com](https://git-scm.com/docs/git-update-ref).
- Lines 934–961. Wait for an explicit child readiness file and observe the delayed cleanup marker after cancellation. [nodejs.org](https://nodejs.org/api/child_process.html).
