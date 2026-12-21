## Commit identity

Capture the index tree before committing. Inspect the resulting commit's tree and full parent list. Fail before publication on a mismatch and retain the local commit for inspection.

## Push scope

Push the checked object ID with an explicit target and disable tag following. Preserve ordinary fast-forward checks and the unchanged path without a remote. The caller remains responsible for staging only authorized files.

## Verification

Use temporary local repositories with an index-changing hook, an annotated tag under push.followTags, an unsupported branch and a competing commit. Keep the existing success and unchanged checks.
