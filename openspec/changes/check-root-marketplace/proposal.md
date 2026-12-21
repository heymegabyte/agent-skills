# Check the root plugin marketplace

## Why

- The marketplace schema permits multiple entries pointing to the same root, blank owners and misspelled fields. The existing test only counts matching names.
- The marketplace name pattern rejects one character and allows doubled separators. Both diverge from the local release profile.

## What Changes

- Use the existing schema validator on the shipped marketplace. Require exactly one local root entry and verify publication metadata against the plugin.
- Align the name and description rules with the release profile. Reject unrecognized fields within the supported local shape.

## Impact

- Release validation only. Preserve installed names, sources, versions and package files. No changes to plugin discovery or authentication.
