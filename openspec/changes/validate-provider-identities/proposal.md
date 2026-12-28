## Why

Six model response handlers accept a bare approval prefix. Topic and slice responses can also supply blank session identifiers. Invalid provenance can reach downstream decisions.

## What Changes

- Apply the conference launcher format consistently before parsing model output.
- Keep optional session IDs optional and preserve supplied topic session IDs.
- Require a nonblank session for planning OpenSpec, reviewing reuse, assessing improvements and verifying delivery.

## Impact

This high priority change affects local adapter validation. It depends on the existing conference receipt format. It does not authenticate providers or change who can launch them.
