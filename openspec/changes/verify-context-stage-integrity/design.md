## Input integrity

Use a private temporary file for the hashed bytes. Limit compressed input to 64 MiB, including growth while copying. The largest current pinned asset is 50,555,159 bytes. Open the final archive without following links and reject special inputs before reading. Trust the configured parent path and require an owned prefix without group or world write access.

## Repeat verification

Walk the expected tree in parent-first order and compare each directory listing before descending. Accept older owner-controlled nested directories with read and search permissions for others inside the private root. Require exact file modes and single links. Stream comparisons for large binaries.

## Publication

Each validated payload moves into its version directory on the same filesystem. A later failure can leave earlier verified releases for reuse. Print binding paths only after the full request succeeds. Cleanup applies to normal errors and catchable interruptions. No cross-directory transaction or recovery from a forced process kill is claimed.
