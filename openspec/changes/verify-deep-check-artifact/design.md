## Decisions

- Use [step outputs](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands) to transfer a single validated directory.
- Allocate a new root beneath runner temp and require a single run containing the JSON report. Preserve the wrapper exit status.
- Keep [artifact uploads](https://github.com/actions/upload-artifact) conditional on success and a nonempty output. Keep the existing retention and read permissions.

## Verification

Exercise the workflow command with a fake scanner returning valid data, invalid data and nonzero status. Seed stale evidence and repeat the successful run. Validate syntax with actionlint without dispatching.
