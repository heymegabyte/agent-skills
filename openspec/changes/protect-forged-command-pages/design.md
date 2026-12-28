## Scope and evidence

Use the existing OpenAPI forge in a fresh directory to verify the exact guide, client, types, command names and page bytes. Reject missing files, links, extra entries and hand edits. Preview alone cannot certify regeneration. Only a scoped comparison can do that.

## Recovery

Require a trusted checkout and an existing private archive parent outside the checkout on the same filesystem. Use a unique archive directory. Preserve the original guide there before renaming the command directory. Replace the guide from a staged file, rolling back the directory on failure. No recursive deletion of input paths.

Interruptions between filesystem operations can leave an archive and an unchanged guide. Inspect the reported archive and working tree before retrying. Restore only into an unoccupied commands path and compare any intervening guide edits first. Run without concurrent writers. Filesystem checks cannot defend against hostile concurrent replacement.

## Verification

Run the actual generator on a local spec in a temporary checkout. Compare bytes before and after dry runs, refusals, successful archival, repeat invocation and recovery. Check the CLI against the repository in preview mode only.
