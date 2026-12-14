## Why

The screenshot analyzer requests text from an image generator. The batch loop bills an API key, skips missing captures and can report success without a single review.

## What Changes

- Use the subscription launcher for both screenshot commands and validate structured reviews locally.
- Require six fresh captures per round and return a failing status for incomplete evidence.
- Preserve the existing command names and document the limits of screenshot review.
