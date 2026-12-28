## Why

The JSON fetch helper returns a successful empty object on parse failure. Error bodies and exception messages can contain private data.

## What Changes

The JSON helper SHALL distinguish failed requests, invalid JSON and intentional empty success responses without echoing untrusted diagnostics.

## Impact

Verify against source and an unpacked candidate locally. Keep hosted systems unchanged.
