## Why

A broken grep or an empty documentation tree currently passes the deprecated model check. The scanner also sends paths into its historical reference filters, so a filename alone can suppress an active recommendation.

## What Changes

- Report incomplete scans separately from findings and clean scans.
- Parse policy rows using Bash read and exercise real and failing grep implementations.

## Capabilities

### New Capabilities

- `verify-model-scan-inputs` covers local model scan completeness.

## Impact

The lint gate returns exit 2 for input or scan errors. Existing partial catalogs remain supported when at least one document is available.
