## Why

The spend hook can expose header fragments in parser errors and silently replace duplicate JSON fields. Unicode labels can also fail when passed to a Fetch request.

## What Changes

- Validate metadata at each layer before merging and hide raw values in errors.
- Preserve Unicode labels as ASCII JSON escapes in the outgoing header.
- Verify attribution and failure behavior without contacting a gateway.

## Impact

The native Paperclip run identifier remains authoritative. The hook stays inert for other providers and runs outside Paperclip.
