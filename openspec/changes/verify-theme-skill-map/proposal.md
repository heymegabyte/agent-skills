## Why

The integration command passes a map with a forbidden root property, four incorrect testing package names and five routes without full validation. A single valid package masks invalid siblings. These failures can send implementation work to the wrong package.

## What Changes

- Correct the package names against the upstream manifests and align the map with its closed schema.
- Check every route and contract link using the existing schema, JSON parser and skill discovery.
- Test positive and negative cases without requiring a sibling checkout.

## Impact

High priority for shared ownership routing. No changes to version 1 fields, skill discovery, package publishing or runtime dependencies.
