## Why

The advisory total combines confidence, severity, review candidates and budget overruns. A reader interpreted 110 high-confidence shared trigger phrases as 110 high-priority defects. Direct routing tests found no omissions for those phrases in isolation.

## What Changes

- State the rating basis for each producer in both report formats.
- Mark aggregate ratings as mixed and keep the existing counts and exit behavior.

## Capabilities

### New Capabilities

- `label-advisory-ratings` explains what each rating measures.

## Impact

Machine readers gain a ratingBasis field per row and totalsBasis at the top level. Numeric totals retain their existing shape.
