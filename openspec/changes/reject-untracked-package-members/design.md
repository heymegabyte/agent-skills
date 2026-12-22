## Membership

Use the [staged file list](https://git-scm.com/docs/git-ls-files) with NUL separators.
Accept only regular stage-zero paths. Ignore index links and unresolved stages.
Exclude [intent-to-add entries](https://git-scm.com/docs/git-diff-files) because their content is still pending.
Use the same membership test even when a generated required list includes a local path.

## Boundaries

Check top-level node_modules through the existing bundled package verifier.
Keep byte comparisons against the working tree and extracted archive.
This gate checks path membership and does not certify that a tracked file is clean or committed.
Keep local names out of the new diagnostic. Never upload a test archive.
