## Why

The OAuth helper checks a substring of Location without checking HTTP status or the requested provider. It also hides verification failures and repeats ambiguous writes under a different credential source.

## What Changes

- Match the exact provider authorization endpoint and status without recording redirect parameters.
- Verify only the providers written by set or wire. Stop on failed writes and propagate verification failures.
- Select a Wrangler login explicitly before writes. Support secret stdin and private broker file inputs.

## Impact

The existing legacy Worker route convention remains in place. A redirect probe does not prove session issuance or a complete login. All new tests use local doubles.
