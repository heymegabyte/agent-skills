# Serialize changes to ownership records

## Why

Two transfers can both read the same owner before either publishes a new record. A release can then remove another instance's claim. A direct rewrite also truncates the visible file.

## What Changes

- Serialize local mutations per change and publish complete handoffs through rename.
- Reject missing flag values, inactive changes and mismatched records before writing.
- Exercise the real command against isolated directories and retain support for minimal session records.

## Impact

The CLI keeps exclusive claim creation and its documented refusal codes. A process killed during mutation can leave a guard directory requiring manual review.
