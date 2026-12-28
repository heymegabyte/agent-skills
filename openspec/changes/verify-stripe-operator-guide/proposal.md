## Why

The Stripe operator guide suggests saving a secret in client configuration and moving the paired base package. It also describes inactive rate limiting as a working implementation.

## What Changes

- Document the actual stdio package, credential boundary and error behavior.
- Verify the catalog and example against local handlers without sending money or connecting to Stripe.

## Capabilities

### New Capabilities

- `verify-stripe-operator-guide` covers Stripe operator instructions.

## Impact

The outer operator guide changes. The generated catalog and server implementation remain unchanged.
