# Verify prompt hydration at the wrapper boundary

## Why

The wrapper takes the first duplicate option and ignores unknown flags. A syntactically valid but incomplete child response can produce a positive hydration receipt or start a host handoff.

## What Changes

- Validate option names, cardinality and paired handoff arguments before reading stdin.
- Reject malformed input objects and incomplete or unrelated child results before either output path.
- Check the entire manifest against the eight supported harnesses and exercise rejection in isolated processes.

## Impact

Valid explicit calls keep their output contract. Ambiguous flags return exit code 2. Invalid requests and results return exit code 1. No client settings or archived records change.
