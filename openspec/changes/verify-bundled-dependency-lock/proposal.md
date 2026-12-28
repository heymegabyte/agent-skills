## Why

The archive and offline install are checked against the same local dependency tree.
A stale installation can agree with itself while differing from package-lock.json.
The existing registry test checks integrity syntax and absence of registry URLs only.

## What Changes

- Compare root identity, direct dependency declarations, binaries and bundle list with the v3 lock.
- Resolve required runtime dependencies through the locked package paths. Require the
  complete set of bundled package manifests before running any installed commands.
- Reject missing and unexpected packages, development-only files, changed dependency
  declarations and package identity drift. Keep registry queries out of the release gate.

## Impact

High priority for reproducible npm releases. Limit the verifier to this repository's
registry-only dependency layout. Verify a clean installation and a real archive. No
dependency bump, publication or runtime configuration change is needed.
