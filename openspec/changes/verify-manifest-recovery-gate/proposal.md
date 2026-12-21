## Why

The website recovery check counts raw substrings and guesses membership from indentation. Hidden examples, missing files and an invalid pack can all produce a passing result.

## What Changes

- Validate membership with the router's own pack contract.
- Check visible recovery links and their expected local files.
- Preserve the advisory report and fail CI on unrecoverable entries.

## Capabilities

### New Capabilities

- `verify-manifest-recovery-gate` covers structural and semantic checks for the website recovery index.

## Impact

The static check uses the existing Python and PyYAML environment. It requires no live router index or network.
