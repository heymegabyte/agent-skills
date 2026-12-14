# Validate built-in stdio requests

## Why

An initialized notification with malformed metadata advances the legacy handshake. A cancellation can leave a queued tool call running and publish its response after the client has stopped waiting.

## What Changes

- Validate notification metadata before changing readiness.
- Reject malformed client identifiers, invalid progress tokens and unsolicited list cursors.
- Track cancellation for each active tool request, preserve ID types and suppress late replies.

## Impact

Applies to the shared built-in dispatcher. Delegated servers and provider configuration remain unchanged.
