## Why

Some RTK collectors accept repeated JSON keys. A later run ID, exit code or usage value can silently override an earlier one and change a reported outcome.

## What Changes

Apply the existing event field check to every JSON input in the metrics collector. Reject nonfinite numbers and preserve the existing distinction between whole records and recoverable transcript lines. Verify the CLI with synthetic conflicts and valid controls.
