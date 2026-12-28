## Why

The npm archive contains 1,976 entries. Only the 853 required paths are compared
against their source bytes. The consumer smoke test executes installed commands
without an independent comparison of the installed copies. A modified or missing
secondary file can pass the current checks.

## What Changes

- Check every reported npm member against its regular source file and extracted copy.
- Reject duplicate paths, unsafe names, unreported files and symbolic links in the extracted tree.
- Compare each declared member again in the offline consumer install before running commands.
- Keep secondary checks independent of the checkout working directory and require numeric fleet totals.

## Impact

High priority for package integrity. Scope covers the local release check and its fixtures.
Keep the required inventory independent so entirely omitted assets still fail. Use real
npm pack and offline install, plus negative fixtures for each mismatch. No publication.

The Git index also identifies selected sources that can disappear from both the tarball
and npm's JSON. Require regular tracked files matched by this project's files patterns,
respecting its final exclusions. Preserve the existing source-only fallback without Git.
