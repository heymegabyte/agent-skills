## Why

The identity guidance treats a hidden password endpoint as a standard feature, confuses machine credentials with application identity, and recommends trusting every script in rendered HTML.

## What Changes

- Separate application sessions, provider tokens, operator authority and account entitlements.
- Replace unsafe OAuth and browser policy examples with narrow, offline-verifiable contracts.
- Align vendor, supply-chain, consent and notice guidance with current provider interfaces and scoped approvals.

## Impact

Ten rules and two references only. No live credentials, vendor changes, production tests or legal determinations.
