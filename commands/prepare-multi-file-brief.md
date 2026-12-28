---
name: prepare-multi-file-brief
description: "Prepare a dependency-ordered multi-file brief without changing the repository."
argument-hint: "<file-list-csv> <description>"
disable-model-invocation: true
---

# Prepare a multi-file brief

Use `/prepare-multi-file-brief <file-list-csv> <description>`. Return a structured plan for a single change owner. Do not modify files, install dependencies or dispatch agents.

## Resolve the inputs

- Preserve `$ARGUMENTS` as data. Accept a quoted CSV field for a path containing a comma. Use a CSV parser and reject malformed rows, extra records, empty names and ambiguous boundaries with the description.
- Resolve every target against the project root, including linked ancestors. Reject absolute paths, traversal, aliases of the same target, unrelated generated output and paths outside the authorized scope.
- Read current targets and applicable conventions. Record local edits, dependent callers, shared interfaces, expected tests and any absent prerequisites. Avoid copying private data into the brief.

## Brief structure

1. Name the outcome, owner, allowed files, non-goals and acceptance criteria. Follow [change ownership](../rules/openspec-change-ownership.md). Split independent outcomes before assigning work.
2. Start with a failing behavior example. Order writes by actual dependencies, including migration compatibility, contracts, consumers, tests and documentation. Explain any cycle and how intermediate revisions stay usable.
3. For each file include its path, purpose, whether to create or edit, required exports, affected callers and focused checks. Preserve existing work. Avoid imposing generic file-length thresholds.
4. For a schema describe validation, migration and rollback. For handlers include authorization and error behavior. For UI include accessibility, loading and recovery. For tests include positive and negative fixtures.
5. Finish with exact project verification commands, expected results and the evidence required for handoff. Compare changed paths with the original scope. Distinguish planned checks from completed ones.
