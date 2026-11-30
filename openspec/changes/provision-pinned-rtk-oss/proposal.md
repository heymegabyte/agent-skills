## Why

Fleet canaries need a reproducible Apache-only binary with verified provenance and an offline installation path. The host bootstrap currently has no RTK installation step.

## What Changes

Add a pinned, cache-aware RTK installer for supported Linux and macOS platforms. Stage and verify the versioned binary before activation. Expose explicit rollback or removal with ownership checks. Bind the installer to the existing fleet bootstrap without enabling any hooks.

## Impact

Requires Python 3 and either access to the official release or a matching offline archive. Runtime interception and fleet promotion depend on their own canary gates.
