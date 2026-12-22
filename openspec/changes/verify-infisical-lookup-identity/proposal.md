# Verify Infisical lookup identity

## Why

The direct reader accepts any string in the response value field, even for a different key or a hidden value. Runtime origin validation is weaker than enrollment. A misspelled transport selects HTTPS silently.

## What Changes

- Reuse the enrollment origin checks and reject unsupported transports and incomplete lookup settings before authentication.
- Confirm that a direct v4 response contains the requested shared key with a visible string value.

## Impact

The HTTPS response must carry the documented name, type and visibility fields. Existing implicit HTTPS and explicit CLI selections remain supported. The CLI returns plain text and cannot attest response metadata.
