## Why

The audit resolves helper paths after changing directories, can execute a target's scripts, prints raw findings and labels missing scanners clean. Its workflow regex ignores quoted, nested and branch references and can edit run scripts.

## What Changes

- Bind tools to the trusted checkout and report incomplete scans separately from findings.
- Check parsed workflow references and dependency values. Keep report output free of scanner logs and dependency strings.
- Preserve the five named checks, add strict scanner availability and test using local synthetic fixtures.

## Impact

High priority for consumers of the audit. Node 24 and PyYAML 6 are existing repository dependencies. Manual workflow jobs need the same parser. No remote scans or Actions runs are needed.
