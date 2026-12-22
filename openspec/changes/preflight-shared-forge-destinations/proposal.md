## Why

Replacing one output changes the shared inode metadata of its other hard links. When two planned replacements share an inode, the second identity check can fail after the first edit is already lost.

## What changes

Detect shared identities among changed outputs during planning. Keep identical files and external links untouched. Use full precision for filesystem comparisons.
