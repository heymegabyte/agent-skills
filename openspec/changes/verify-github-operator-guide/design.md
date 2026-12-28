## Context

Both variants participate in the registry. The generated inner guide and pruning policy are the tool inventory. The operator guide should explain what that inventory proves.

## Decisions

- Retain both source trees and switch client registration independently of generation.
- Scope authentication to the selected operation and distinguish tools/list from provider access.
- Document the actual stdio handler and keep optional controls separate.

## Verification

Compare the ordered list against the generated guide and the name set against policy. Build a disposable copy and run the example, failure and size controls with a simulated transport. No provider credentials or live requests are required.
