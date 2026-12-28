## Approach

Use one renderer for the standalone map and checkout catalog. Pass the proposed registry directly so generation cannot use old counts. Keep custom roots independent of checkout metadata.

## Failure handling

Validate the map destination and compare the prefix ahead of the generated server table before adding it to the existing staging set. Reject unrelated edits with recovery guidance. Publish the registry last. Individual renames cannot guarantee a transaction across files, so rerun the read-only check after any interruption.
