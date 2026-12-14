# Align the environment example with project policy

## Why

The example presents product API keys as internal prerequisites, omits Pixabay from portfolio mode and activates over a hundred assignments when copied. The last behavior can replace existing configuration with empty strings.

## What Changes

- Document the exact key groups from the local checker and distinguish them from runtime defaults.
- Keep the reference inert and separate optional services from subscription CLI setup.
- Add offline checks for all groups, missing placeholders, duplicate definitions and policy drift.

## Impact

Only the contributor reference changes. The checker, production services, accounts and local configuration remain unchanged.
