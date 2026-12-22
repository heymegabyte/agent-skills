## Why

A failed deployment can trigger advice to restore production data without checking later writes. Alert rules confuse historic and current disk failures. The logging guide conflates severity formats and permits raw diagnostic context. The budget rule combines incompatible time and request measurements.

## What Changes

- Bound recovery actions by ownership, retry safety and compatibility.
- Distinguish service objectives, alert persistence and release decisions.
- Require private data filtering and verified export before relying on logs.
- Separate reversible changes from destructive state transitions.

## Capabilities

### New Capabilities

- `reconcile-reliability-rules` covers safe operational decisions in six shared rules.

## Impact

Only rule guidance changes. Production monitors, thresholds, external services and data remain untouched.
