# Preserve adapter evidence during process cleanup

## Why

The real deadline fixture failed twice on macOS. Cleanup raised PermissionError and the outer finalizer signalled the group again. The resulting traceback lost the timeout outcome and skipped the private trace.

## What Changes

Settle a launched process once. Confirm disappearance after transient denial on an exited leader with bounded signal-zero probes. Retain failures when group cleanup cannot be confirmed. Exercise both native entrypoints without live providers.
