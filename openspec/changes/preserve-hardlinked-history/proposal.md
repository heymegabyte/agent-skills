## Why

Removing one name of a hard-linked snapshot changes the shared inode. Cleanup then rejects the second name after partially deleting a session. This can lose rewind history without any concurrent writer.

## What changes

Protect the whole affected entry before pruning and identify skipped entries in preview and apply output. Continue pruning eligible independent entries.
