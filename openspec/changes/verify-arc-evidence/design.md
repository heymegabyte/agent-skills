## Decisions

- Resolve the user-supplied start and current HEAD to immutable commits. Require ancestry using [Git merge-base](https://git-scm.com/docs/git-merge-base).
- Match [NUL-delimited Git records](https://git-scm.com/docs/git-diff) by path. Disable rename inference for reproducibility. A move counts as deletion plus addition.
- Use separate status and line summaries. Exclude binary counts from line totals and separate submodule pointer changes. Reject invalid UTF-8 paths rather than conflating names.
- Keep collection read-only. The operator command owns narrative, review, report publication and advancing the source marker after success.
- Separate historical estimates, measured output and verified user impact. Preserve the existing reports without retrospectively changing their claims.

## Verification

Exercise a temporary repository with unusual names, binary files, mode changes, deletions, moves, unrelated histories and dirty working files. Compare real committed output against independent Git commands. Verify the command inventory and package contents.
