## Why

A malformed status can become a healthy projection through property-key coercion. The proposal writer can also follow a configured repository path after its original directory has been replaced, and compare existing content through lossy UTF-8 decoding.

## What Changes

- Check doctor status, time and digest before mapping to a UI state.
- Bind proposal writes to the configured directory identity, preserve existing files and compare exact bytes.
- Keep proposal scratch files private and clean up failed writes.

## Impact

Valid doctor summaries and proposal paths keep their existing structure. Invalid inputs and replaced repositories fail before producing evidence.
