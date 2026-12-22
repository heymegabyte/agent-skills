## Why

- First-match verification accepted duplicate blocked records, unrelated targets, invalid statuses and impossible timestamps. Dispatch accepted references alone.

## What Changes

- Validate records at issuance and verification. Require resolved, kind-specific records before accepting behavioral task completion.
- Keep existing persisted references and historical replay stable. Reject new reference-only completions.
