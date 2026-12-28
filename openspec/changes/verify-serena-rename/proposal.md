# Verify Serena rename evidence

## Why

The rename client can accept an invalid RPC envelope as a successful edit. A malformed reference payload can also raise an uncaught exception instead of activating the existing fallback.

## What Changes

- Check response identity and tool content before accepting a candidate.
- Answer server pings during active calls and preserve asynchronous notifications.
- Reject malformed reference evidence before comparing call sites.

## Impact

The Python adapter retains its CLI, pinned server and output contract. Local tests simulate the wire protocol without a live language server.
