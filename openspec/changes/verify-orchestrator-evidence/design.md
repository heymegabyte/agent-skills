## Reviewed evidence

Reviewed the full orchestrator and its 27 original tests at 55bfce85. The ranges below refer to the revised files. External references explain runtime behavior. Project policy determines the approval conditions.

### tests/evidence-gated-orchestrator.test.ts

- Lines 1–111 cover fixture setup, mock receipts and temporary trees. Use [unique fixture directories](https://nodejs.org/api/fs.html#fsmkdtempsyncprefix-options) and [suite teardown](https://nodejs.org/api/test.html#afterfn-options) even after failures.
- Lines 112–208 cover intake, digest binding, pre-integration review and retries. Recompute [SHA-256 digests](https://nodejs.org/api/crypto.html#hashdigestencoding) and assert terminal attempts separately.
- Lines 209–334 cover capacity, risk, research, dissent and convergence. Check asynchronous failure and preserved evidence with [assert.rejects](https://nodejs.org/api/assert.html#assertrejectsasyncfn-error-message).
- Lines 335–418 cover missing adapters, invalid receipts, synthesis, topic planning and single ownership. Use explicit [boolean semantics](https://json-schema.org/understanding-json-schema/reference/boolean) and [array constraints](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 419–595 cover overlapping reuse, multiple changes, improvements and capture. Review [allSettled outcomes](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled) independently.
- Lines 596–716 cover assignment, accepted excerpts and proposal paths. [Structured clones](https://nodejs.org/api/globals.html#structuredclonevalue-options) separate evidence from mutable host arguments.
- Lines 717–793 cover materialized revisions and worker checkout. Check [Git ancestry](https://git-scm.com/docs/git-merge-base) and [worktree lifecycle](https://git-scm.com/docs/git-worktree) in a synthetic repository.
- Lines 794–931 cover model review and independent-change failure alongside reuse. Inspect blocker propagation and partial receipts with [strict assertions](https://nodejs.org/api/assert.html).
- Lines 932–997 cover host boundaries, malformed verdicts and aliasing. Exercise [strict equality](https://nodejs.org/api/assert.html#assertstrictequalactual-expected-message) on retained receipt data.

### bin/evidence-gated-orchestrator.ts

- Lines 1–186 cover imports, slots, topic synthesis and compiler inputs. [Node crypto](https://nodejs.org/api/crypto.html) supplies digest primitives. Provider eligibility follows local rules.
- Lines 187–260 cover reuse proposal generation and capture. Apply the same path format to both writers and pass cloned proposals.
- Lines 261–424 cover adapters, receipts, planning and errors. [TypeScript literal inference](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#literal-inference) explains why typed host inputs and runtime checks are both necessary.
- Lines 425–515 cover research through selection and ranking. Verify cited mock evidence and preserve the intake across [structured clones](https://nodejs.org/api/globals.html#structuredclonevalue-options).
- Lines 516–578 cover materialization, frozen ownership and traceability. Review the [ancestor test](https://git-scm.com/docs/git-merge-base) and committed artifacts.
- Lines 579–643 cover concurrent extraction, execution, partial failure and integration. Resolve both branches before inspecting the [settled results](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled).
- Lines 644–670 cover adversarial review. Require true booleans at both levels, no outstanding blockers, nonempty launcher identifiers and string digests. Keep optional session IDs meaningful.
- Lines 671–749 cover supplemental improvements and completion. Validate each [Git ancestor](https://git-scm.com/docs/git-merge-base) against the integrated checkout.
- Lines 750–777 cover host arguments, module loading, input and output. The CLI uses [Node process exit codes](https://nodejs.org/api/process.html#processexitcode). This part received source review only.

### bin/local-codex-deliberation.ts

- Lines 1–49 cover [child process handling](https://nodejs.org/api/child_process.html#child_processexecfilefile-args-options-callback) and parsing. No live provider ran.
- Lines 50–120 cover result selection, retry and caching. Type the finding against ResearchFinding to prevent [literal widening](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#literal-inference). The native retry fixture uses a local stand-in.

## Verification and limits

- Eight controls failed before implementation, including the accepted-source path test. After correction all 34 orchestrator tests and the separate local research retry fixture passed.
- Strict TypeScript checks cover the orchestrator, its test and transitive imports. Providers and deployments remain outside this synthetic test.
- A valid path proves its format only. The custom writer is responsible for persistence. Digests and reviewer labels depend on the configured host.
