## Why

The native hook sends prompt text in router arguments. Process listings and command errors can disclose that text. Decoding errors can silently change the request.

## What Changes

- Use the existing stdin contract for both subprocesses and reject malformed input before routing.
- Keep child error output and raw request fragments out of diagnostics.

## Impact

Preserve successful context output, the legacy prompt alias and existing nonblocking failure status.

- Reject malformed raw prompt bytes in the shared hydrator CLI, including direct invocations.
