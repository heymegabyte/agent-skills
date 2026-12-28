## Why

Both release commands recommend quarantined authentication. Their HTTP probe can accept a redirect to a different site and a successful HTML fallback at the health path. Operators need evidence tied to the released version.

## What Changes

- Replace global key instructions with scoped authentication and explicit release ownership.
- Add an opt-in revision check to the existing CLI and keep basic diagnostic probes compatible.
- Document the response contract and exercise the real argument parser and HTTP decisions with synthetic responses.

## Capabilities

### New Capabilities

- `verify-release-command-guidance` binds release evidence to the selected origin and expected revision.

## Impact

Two command guides, the zero-dependency control-plane CLI and offline tests. No live releases or credentials.
