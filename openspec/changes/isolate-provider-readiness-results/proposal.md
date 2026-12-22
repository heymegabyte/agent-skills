## Why

Mutating one returned readiness object could turn a cached rejection into success. A fractional status also passed, and a date-only retry value could block the provider for decades.

## What Changes

- Keep shared observations internal and copy receipts for each caller.
- Validate HTTP status and retry timing, including valid service-unavailable retry requests.
- Reject malformed local curl replies and protect credentials and timeout handling.

## Impact

Existing provider selection and approved fallback rules remain intact. Only 429 represents throttling. A dated 503 suppresses repeat probes without granting new fallback authority.
