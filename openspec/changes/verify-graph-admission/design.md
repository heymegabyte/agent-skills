## Admission boundary

Move the existing [bounded descriptor reader](https://nodejs.org/api/fs.html) into admission and re-export it from dispatch to preserve scheduler imports. Reject symlinks, nonregular files, oversized records and [invalid UTF-8](https://encoding.spec.whatwg.org/). Assume trusted parent directories.

Compare the [validator output](https://nodejs.org/api/child_process.html) against the host binary, canonical state and [worktree root](https://git-scm.com/docs/git-rev-parse), task, repo and checkpoint. Perform these checks before the exclusive marker. Recheck expiry and cancellation after asynchronous validation. Retain markers for indeterminate launches.

## Verification

Use disposable records, a local validator and an IPC fixture. Validate competing claims, retry after rejected input, endpoint cleanup and terminal evidence without running a provider.
