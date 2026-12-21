# Verify the shared ownership policy

## Why

- The four installed files share the full ownership section but differ elsewhere. Comparing whole files reports unrelated provider customization as ownership drift.
- Repeating a copy cannot detect installer changes. Fixed temporary files collide across runs. An empty hook object previously passed the handler count.

## What Changes

- Check the full or compact canonical ownership passage exactly once. Preserve the distinction between installed instructions and runtime behavior.
- Exercise the actual fleet instruction projection twice under a private home and check each provider against its own source.
- Validate handler identity and check command results without shared temporary reports.

## Impact

- High priority for trustworthy cross-provider checks. No remote activation or machine configuration changes. Requires the existing Node TypeScript runtime.
