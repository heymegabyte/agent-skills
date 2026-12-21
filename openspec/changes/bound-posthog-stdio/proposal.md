# Verify the PostHog stdio contract

## Why

- The response timer stops at headers. Full body buffering precedes character-based truncation, so multibyte input and response limits are inaccurate.
- The insight creator only accepts a response format. The flag updater sends a full replacement for a partial edit. Credentials and project selections have ambiguous fallbacks.

## What Changes

- Bound UTF-8 arguments and streamed response bytes, preserve request cancellation through the body and suppress upstream diagnostics.
- Keep the 13 names and their order. Validate the instance, route scope, pagination and payloads. Send partial flag updates using PATCH.
- Verify with a compiled SDK client over stdio using simulated provider traffic. Keep live data and configuration untouched.

## Impact

- High priority for callers of the hardened adapter. Require explicit project or environment configuration and a private API key before sending requests.
