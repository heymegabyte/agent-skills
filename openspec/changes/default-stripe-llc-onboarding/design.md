## Decisions

Keep the same compact instructions in the standalone Stripe skill and the existing payments pack so independently installed clients see the full procedure. Check parity and trigger coverage after regeneration. A future OpenAPI refresh must retain the reviewed instructions. The country preference applies to proposed account settings only. Match verified entity and account identity separately.

## Verification and rollback

Run `node openspec/changes/default-stripe-llc-onboarding/verify.mjs` and strict OpenSpec validation. Check that the installed Claude and shared agent directories resolve to the reviewed skill. Restore their previous links to roll back. No Stripe requests, authentication or live financial tests are part of verification.
