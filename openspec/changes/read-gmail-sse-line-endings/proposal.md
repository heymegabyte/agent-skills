# Read complete Gmail event streams

## Why

The connector recognizes LF and CRLF but misses events terminated by bare CR. A successful call can appear unconfirmed and invite an unsafe retry.

## What Changes

Support all three event line endings and mixtures across chunks. Discard an incomplete final event and stop reading after confirmation.

## Impact

The connector remains single attempt with the same credential, destination, response budget and JSON-RPC identity checks.
