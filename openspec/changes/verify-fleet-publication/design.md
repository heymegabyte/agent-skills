## Commit identity

- [Fetch](https://git-scm.com/docs/git-fetch) the explicit main ref. Resolve [FETCH_HEAD as a commit](https://git-scm.com/docs/git-rev-parse) to support clones with no main tracking ref.
- Capture the result once. Compare a graph worker's tested commit against that result. Use [zero-delimited names](https://git-scm.com/docs/git-diff) for path accounting and [porcelain status](https://git-scm.com/docs/git-status) for cleanliness.
- The [ancestry check](https://git-scm.com/docs/git-merge-base) and [push refspec](https://git-scm.com/docs/git-push) use that same commit. Never push a moving branch name or force a remote update.
- Refuse a hollow turn before any push. A deliberate review with meaningful recorded actions can complete without changing main. Explicit negative statuses and unexpected exit codes stop publication.

## Confirmation and recovery

- Compare the exact branch returned by [ls-remote](https://git-scm.com/docs/git-ls-remote) with the candidate. The observation is a point in time. A subsequent advance can require reconciliation even if the commit is already reachable.
- Retain local changes and ambiguous outcomes. Only attempt ordinary [worktree removal](https://git-scm.com/docs/git-worktree.html) after confirming HEAD and cleanliness. A cleanup-only failure records a warning. A changed checkout needs review even when publication succeeded.
- A [process timeout](https://docs.python.org/3/library/subprocess.html#subprocess.TimeoutExpired) cannot establish whether the server has already accepted a push. Do not retry automatically. Inspect the original run and branch history first.

## Offline evidence

- Use [temporary homes](https://docs.python.org/3/library/tempfile.html#tempfile.TemporaryDirectory), local bare remotes and [controlled command outcomes](https://docs.python.org/3/library/unittest.mock.html#unittest.mock.Mock.side_effect). The remote tests exercise publication, mismatched readback, concurrent commits, whitespace in names, failed checks and cleanup.
- The graph tests exercise [bundle verification](https://git-scm.com/docs/git-bundle), local dispatch and retained context. [Process isolation](https://docs.python.org/3/library/multiprocessing.html) and [file locks](https://docs.python.org/3/library/fcntl.html#fcntl.flock) allow independent repositories to progress concurrently.
- The receipt tests use [SQLite transactions](https://docs.python.org/3/library/sqlite3.html#transaction-control), [recursive queries](https://www.sqlite.org/lang_with.html), synthetic CLI events and local [summary output](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands#adding-a-job-summary). Check known zeros separately from absent observations.
- The [run attempt](https://docs.github.com/en/actions/reference/workflows-and-actions/variables) identifies one execution attempt. Synthetic tests do not establish hosted service status or authorize remote work.
