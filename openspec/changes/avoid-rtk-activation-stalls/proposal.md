# Prevent RTK setup stalls

## Why

A suspended installer can hold the activation lock indefinitely. Another invocation then waits without a deadline, even for an offline removal.

## What Changes

- Report a busy activation lock immediately and leave the managed files unchanged.
- Verify contention and a successful retry using a separate process and a disposable prefix.
