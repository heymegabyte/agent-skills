# Validate installed loop links

## Why

The installer flattens two source directories into one project directory. A checkout-only link can pass validation while a valid shared-to-template link fails.

## What Changes

- Check links in declared loop documents against the files supplied at initialization.
- Diagnose invalid manifests and malformed link destinations without losing unrelated diagnostics.
- Exercise cross-directory links, missing package members and fresh installations.

## Impact

Keep seed bytes and local project notes unchanged. The validator remains usable in a release archive.
