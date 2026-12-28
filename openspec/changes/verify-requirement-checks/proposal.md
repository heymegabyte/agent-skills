## Why

A dangling ledger symlink yields an empty passing coverage report. Linked metadata directories can redirect writes outside the project. Existing CLI tests can silently accept unsuccessful setup commands.

## What changes

Check project directories and the final ledger file before reading and writing. Require expected subprocess statuses and exercise coverage across active and closed requirements.
