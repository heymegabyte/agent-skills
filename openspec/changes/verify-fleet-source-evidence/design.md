# Local fleet source selection

## Decision

Compare the physical checkout root with Git’s top level, preserve path whitespace, resolve HEAD to a commit and compare the exact cached tracking ref. Local status settings cannot hide untracked work from this check. Inspect an installed link before following it.

The verifier reads a local snapshot. It neither contacts the remote nor locks the source after validation. Host-specific configuration and transport were reviewed statically. The fixture suite only executes local source checks.

## Section research

### bin/sync-fleet-harnesses.ts

- Lines 1–11. Treat the host list as declared topology. No machine was contacted. [os](https://nodejs.org/api/os.html).
- Lines 12–17. Keep process and filesystem dependencies native to the CLI. [child process](https://nodejs.org/api/child_process.html).
- Lines 18–39. Review machine descriptors and the nullable target that marks local work. [objects](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 40–49. Scope payload fields to their declared transport boundary. No credential or host operations were exercised. [os](https://nodejs.org/api/os.html).
- Lines 50–63. Keep the source selection and the returned evidence distinct. [objects](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 64–73. Use stable error classifications for callers. [Error](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error).
- Lines 74–85. Remove repository-local selectors inherited by Git hooks before reading the chosen checkout. [githooks](https://git-scm.com/docs/githooks).
- Lines 86–96. Bound the subprocess and remove only the final newline so path whitespace survives. [child process](https://nodejs.org/api/child_process.html).
- Lines 97–104. Normalize filesystem resolution failures to the calling classification. [fs](https://nodejs.org/api/fs.html).
- Lines 105–113. Require the canonical selected directory to equal Git’s checkout root. [git-rev-parse](https://git-scm.com/docs/git-rev-parse).
- Lines 114–117. Resolve HEAD as a commit and compare the entire expected identifier. [git-rev-parse](https://git-scm.com/docs/git-rev-parse).
- Lines 118–121. Use porcelain output with explicit untracked and submodule choices even when the caller suppresses them. [git-status](https://git-scm.com/docs/git-status).
- Lines 122–125. Resolve the exact tracking branch. An abbreviated name can select a tag. [git-show-ref](https://git-scm.com/docs/git-show-ref).
- Lines 126–137. Inspect the link itself before following it. Broken links must fail. [fs](https://nodejs.org/api/fs.html).
- Lines 138–149. Record the canonical checkout and cached tracking revision without assuming a network refresh. [git-worktree](https://git-scm.com/docs/git-worktree).
- Lines 150–163. Parse operation modes before interpreting paths or checking repositories. [process](https://nodejs.org/api/process.html).
- Lines 164–169. Keep the explicit target set repeatable. [Set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 170–176. Reject repeated scalar arguments before an earlier value can be lost. [Map](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 177–192. Require full commit identifiers for switches and reject overlapping modes. [gitrevisions](https://git-scm.com/docs/gitrevisions).
- Lines 193–207. Keep destination and stage selection separate from local source-only probes. [Set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 208–222. Resolve source and link paths relative to the invoking process. [path](https://nodejs.org/api/path.html).
- Lines 223–238. Keep the local machine descriptor as data. [objects](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 239–256. Review the first workstation entry against the declared target shape. [objects](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 257–274. Check the second workstation descriptor and optional deployment fields. [objects](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 275–292. Check the third workstation’s repository metadata against the same type. [objects](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 293–313. Review optional host-specific metadata on the final descriptor. All host state remains unverified. [objects](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 314–331. Distinguish synchronous process status and captured streams. [child process](https://nodejs.org/api/child_process.html).
- Lines 332–343. Use the same local Git environment for the clone subprocess. Other child environments are unchanged. [child process](https://nodejs.org/api/child_process.html).
- Lines 344–362. Inspect asynchronous input and exit handling without invoking remote commands. [stream](https://nodejs.org/api/stream.html).
- Lines 363–380. Review how filesystem identity distinguishes absent and ambiguous destination states. [test.1](https://man7.org/linux/man-pages/man1/test.1.html).
- Lines 381–398. Trace destination root, revision and managed directory checks as static code. [git-rev-parse](https://git-scm.com/docs/git-rev-parse).
- Lines 399–410. Distinguish working changes from a clean revision match. [git-status](https://git-scm.com/docs/git-status).
- Lines 411–421. Review temporary stage naming and lifetime without allocating remote state. [mktemp.1](https://man7.org/linux/man-pages/man1/mktemp.1.html).
- Lines 422–439. Check the staged worktree root and expected HEAD before activation. [git-worktree](https://git-scm.com/docs/git-worktree).
- Lines 440–446. Inspect the no-clobber move and final directory postcondition. [mv.1](https://man7.org/linux/man-pages/man1/mv.1.html).
- Lines 447–460. Review parallel probe status aggregation and the fallback state. [all](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all).
- Lines 461–477. Compare retained checkout status expectations to the selected source check. [git-status](https://git-scm.com/docs/git-status).
- Lines 478–487. Review retained versus absent states and the early return. [test.1](https://man7.org/linux/man-pages/man1/test.1.html).
- Lines 488–498. Review retention postconditions and leave remote logic unchanged. [mv.1](https://man7.org/linux/man-pages/man1/mv.1.html).
- Lines 499–506. Check how stage names are validated before local export. [child process](https://nodejs.org/api/child_process.html).
- Lines 507–515. Trace the local clone from the canonical checkout. [git-clone](https://git-scm.com/docs/git-clone).
- Lines 516–521. Check detached checkout by full revision and explicit origin assignment. [git-checkout](https://git-scm.com/docs/git-checkout).
- Lines 522–530. Review transfer completion and local temporary directory cleanup. No transfer ran. [rsync.1](https://man7.org/linux/man-pages/man1/rsync.1.html).
- Lines 531–544. Inspect the returned retention status and failure classes. [child process](https://nodejs.org/api/child_process.html).
- Lines 545–560. Review the filesystem boundary for host material as static source only. [fs](https://nodejs.org/api/fs.html).
- Lines 561–575. Trace serialized input into the machine descriptor. No payload was exchanged. [rfc8259](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 576–592. Identify which local instruction documents the existing mapping projects. [memory](https://code.claude.com/docs/en/memory).
- Lines 593–613. Read the JSON configuration update path. Existing parsing and publication behavior remain outside the source check. [rfc8259](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 614–622. Review the separate Codex configuration format. [mcp](https://developers.openai.com/codex/mcp/).
- Lines 623–636. Keep the OpenCode client settings path scoped to that client. [mcp-servers](https://opencode.ai/docs/mcp-servers/).
- Lines 637–643. Review host identity settings as static configuration only. [git-config](https://git-scm.com/docs/git-config).
- Lines 644–655. Identify the external CLI boundary. This change makes no account operations. [child process](https://nodejs.org/api/child_process.html).
- Lines 656–667. Review filesystem calls for host-local state without materializing it. [fs](https://nodejs.org/api/fs.html).
- Lines 668–687. Review per-host path assembly and the conditional append branch without applying it. [path](https://nodejs.org/api/path.html).
- Lines 688–701. Distinguish static payload conversion from actual host installation. [buffer](https://nodejs.org/api/buffer.html).
- Lines 702–704. The remote completion string is outside the local receipt and was never treated as host evidence. [process](https://nodejs.org/api/process.html).
- Lines 705–711. Verify the source-only branch returns before destination work. [process](https://nodejs.org/api/process.html).
- Lines 712–722. Trace switch script selection to the versioned blob. [git-show](https://git-scm.com/docs/git-show).
- Lines 723–729. Review returned switch status and serialized receipt. [child process](https://nodejs.org/api/child_process.html).
- Lines 730–739. Inspect stage-only output independently from activation. [all](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all).
- Lines 740–751. Keep blocked destination states observable in the exit status. [process](https://nodejs.org/api/process.html).
- Lines 752–764. Confirm source verification precedes host-specific inputs. These steps were excluded from all tests. [child process](https://nodejs.org/api/child_process.html).
- Lines 765–780. Review the boundary between collected inputs and the subsequent operation. [child process](https://nodejs.org/api/child_process.html).
- Lines 781–791. Compare the existing local installation branch with the preflight link check. [fs](https://nodejs.org/api/fs.html).
- Lines 792–803. Review rechecking the destination state before deciding whether to transfer. [git-status](https://git-scm.com/docs/git-status).
- Lines 804–811. Check activation status before the existing success output. [child process](https://nodejs.org/api/child_process.html).
- Lines 812–835. Inspect concurrent convergence aggregation. No remote completion claim was tested. [all](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all).
- Lines 836–841. Identify the separate output stream for host results. [process](https://nodejs.org/api/process.html).
- Lines 842–853. Check the direct invocation guard and structured source error path. [url](https://nodejs.org/api/url.html).

### tests/fleet-source-evidence.test.ts

- Lines 1–9. Use Node’s native test runner with an explicit CLI path. [test](https://nodejs.org/api/test.html).
- Lines 10–18. Keep the fixture home and installation path under one temporary directory with test cleanup. [fs](https://nodejs.org/api/fs.html).
- Lines 19–23. Initialize an isolated SHA-1 repository using a bounded subprocess. [git-init](https://git-scm.com/docs/git-init).
- Lines 24–29. Build the tracking ref locally from an empty fixture commit. [git-update-ref](https://git-scm.com/docs/git-update-ref).
- Lines 30–39. Invoke only the source check and separate normal output from errors. [child process](https://nodejs.org/api/child_process.html).
- Lines 40–48. Require a failing status and matching structured classification. [assert](https://nodejs.org/api/assert.html).
- Lines 49–56. Reject nested and missing roots. [git-rev-parse](https://git-scm.com/docs/git-rev-parse).
- Lines 57–67. Use a tag collision and a missing tracking ref to prove exact lookup. [gitrevisions](https://git-scm.com/docs/gitrevisions).
- Lines 68–74. Override hidden untracked status in a disposable checkout. [git-status](https://git-scm.com/docs/git-status).
- Lines 75–82. Give the child a conflicting inherited Git context and require the selected worktree to win. [githooks](https://git-scm.com/docs/githooks).
- Lines 83–88. Distinguish a dangling relative link from absence. [fs](https://nodejs.org/api/fs.html).
- Lines 89–95. Reject each repeated scalar selection independently. [Map](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 96–108. Accept a detached linked worktree with a trailing space and a matching relative symlink. [git-worktree](https://git-scm.com/docs/git-worktree).
