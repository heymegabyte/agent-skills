## Distinguish ordinary and hidden entries

Use [git ls-files -v](https://git-scm.com/docs/git-ls-files) with a NUL terminator and an exact path. A regular tracked caller has an uppercase H tag. A new caller can have no entry. Keep status checks for local edits and ignored files.

## Verification

Exercise preview, local writes and publication with temporary repositories only. Cover both hidden flags, sparse absence, and a flag change during the shared revision lookup. Confirm normal generation and replay still work.
