## Why

A proportional font can render fewer characters wider than a longer label. Character counts and fixed translation multipliers cannot guarantee stable button dimensions.

## What Changes

- Use rendered label sizing, accessible text and narrow layout verification.
- Preserve the historical incident as context and retain the existing routing metadata.

## Capabilities

### New Capabilities

- `verify-button-reservations` defines how to check changing control labels.

## Impact

This changes authoring guidance only. Product code and platform configuration remain unchanged.
