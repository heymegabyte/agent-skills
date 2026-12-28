## Why

A clean copy of the existing tests passed with five independent regressions. They missed the wrong acknowledgement ID, lost caching, removed Codex support, a duplicate package and the loss of the transport deadline signal. Each run also left three fixture directories.

## What Changes

- Exercise the two response protocols explicitly with offline transports. Check the deadline, fallback, recovery and identity of queued events.
- Exercise the supported and rejected architect declarations and compare full package names.
- Remove temporary repositories and queues even after assertion failures.

## Impact

Only the offline triad test suite changes. All five mutations must fail independently. No provider setup or runtime behavior changes.
