# Preserve committed consumer evidence

## Why

Inherited Git repository variables can redirect the scanner to another checkout. Local replacement objects can change a measured import while preserving its reported revision.

## What Changes

- Isolate all read-only Git calls from the invoking repository and ignore replacement objects.
- Exercise the CLI against disposable provider and consumer checkouts.
