## Decisions

Separate a first-party CSP from product-specific integrations. Use a fresh nonce with each rendered response. Separate approximate abuse mitigation from coordinated accounting. Keep Turnstile verification server-side with trusted hostname and action values.

## Verification

Execute the TypeScript examples in isolation with mocked fetch. Reject mismatched, malformed and unavailable challenges. Confirm distinct nonces and verify metadata and generated manifests.
