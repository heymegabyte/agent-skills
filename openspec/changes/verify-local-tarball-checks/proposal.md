## Why

The tarball rule silently misses local archives supported by npm and can report package-shaped examples in unrelated files.

## What Changes

- Scope the check to consumer manifests and the annotated fixture.
- Exercise local paths, remote archives, development links and similarly named packages.

## Capabilities

### New Capabilities

- `verify-local-tarball-checks` covers local dependency archive diagnostics.

## Impact

The existing advisory ID and severity remain stable. No packages are installed or rewritten.
