## Why

An occupied installation path can leave a fresh checkout moved even though link creation fails.
A stage with external Git metadata can also pass checks that a later checkout switch refuses.

## What Changes

Reject occupied paths before promotion, verify staged Git ownership and validate stage names.
Use isolated fixtures with GNU utilities to cover promotion and retention without a remote connection.
