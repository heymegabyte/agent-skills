# Task claim boundaries

- Keep the existing command arguments, root-relative lock name, record format and claim commit subject. Use a portable filename digest for compatibility. Reject multiline records and empty names.
- Serialize cooperating callers per worktree. Check the actual tree, index and local filesystem before exclusively creating the lock. Keep existing locks, including links and unstaged deletions, untouched.
- Resolve the checked-out branch's upstream and verify its current tip before committing. Require a single push destination. Keep normal Git hooks and commit only the lock. Check the resulting parent, path and bytes before a non-forced push of that exact commit.
- Report success only after remote readback. If transport or hooks fail, stop without resetting history or discarding edits. Preserve ambiguous commits for reconciliation. A nonzero exit never authorizes work.
- The repository's only other tracked reference is its architecture index. There is no caller requiring mixed stdout or a blanket reset. Tests use temporary file-only Git remotes and isolated configuration.

## Primary references

Review [Git commit path selection](https://git-scm.com/docs/git-commit), [remote heads](https://git-scm.com/docs/git-ls-remote), [explicit push refspecs](https://git-scm.com/docs/git-push), [hook behavior](https://git-scm.com/docs/githooks) and [Bash redirection](https://man7.org/linux/man-pages/man1/bash.1.html).
