## Why

Seven workflows accept automated events or caller jobs. Issue and PR updates require unnecessary write access. Several checks suppress errors or use missing runners.

## What Changes

- Reserve standalone workflows for exceptional dispatch, guard the shared loop against automated callers and keep its input contract.
- Move results to read-only reports. Record independent check commands, cadence and thresholds and validate the workflow boundaries offline.
