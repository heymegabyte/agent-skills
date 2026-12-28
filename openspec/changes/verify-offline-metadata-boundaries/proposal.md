## Why

Static checks accept root fallback directives after body text and mistake text inside obsolete HTML elements for active markup. This can hide an unvalidated public page or satisfy the structured data gate with inert examples.

## What Changes

- Close the metadata collection window on visible text, preserving normal document prefixes.
- Handle raw text in noframes and the remaining input after plaintext.
- Exercise real offline command outputs with valid and invalid fixtures.

## Capabilities

### New Capabilities

- `verify-offline-metadata-boundaries` specifies which markup contributes to static validation.

## Impact

The shared static scanner and offline validator tests change. Browser verification remains necessary for dynamic DOMs.
