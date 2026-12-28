# Verify YAML agent profiles offline

## Why

The profile check crashes without local Claude settings, skips YAML sequences and accepts numeric prefixes as turn limits. Empty collections can pass without any validation.

## What Changes

- Reuse the packaged profile reader for aliases, delimiters and duplicate keys.
- Require meaningful fields and positive integral turn limits when supplied.
- Treat local server availability as advisory and distinguish exact references from prefix collisions.
- Apply the finance profile turn budget to the resource broker and require current entitlement evidence.

## Impact

The local validator now shares the Python 3 and PyYAML dependency of the fallback audit. Preserve the JSON report fields and warning-only exit status. No server connections are needed.
