# Restore the portable Paperclip instructions package

## Why

The December Paperclip dependency additions diverge from the locked package. The portable instructions must install from a packed archive with an empty cache. The catalog also rejects four existing rules with missing routing metadata. Both failures block staging the requested Daytona instructions.

## What Changes

Codex owns this bounded repair. Declare the three pinned host tools as optional peers, retain every runtime bundle dependency, synchronize the lock and complete the four missing headers with the catalog's default values. Preserve the rule text.

## Capabilities

### New Capabilities

- `portable-paperclip-instructions` defines how operator tools coexist with offline distribution.

## Impact

A controller or development host installs Paperclip explicitly. A consumer installing the instructions through npm will no longer fetch a controller. No installed host tools are removed.
