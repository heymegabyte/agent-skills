## Why

A combined list can pair a development client ID with a production secret. Line matches in TOML also miss inline requirements and include unrelated tables. The operator needs to distinguish incomplete evidence from a valid empty declaration.

## What Changes

Provide a local reader for one reviewed Wrangler file. Separate named environments and the top level, keep variable names distinct from required secrets and reject ambiguous input without printing values.

## Impact

Only the OAuth provisioning rule, the offline reader and its tests. No provider requests or configuration changes.
