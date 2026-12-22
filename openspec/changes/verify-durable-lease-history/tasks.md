## 1. Durable writer history

- [x] 1.1 Reproduce missing evidence, time reversal and incorrect replay with offline fixtures.
- [x] 1.2 Verify state progression, persisted receipts and expiry boundaries.
- [x] 1.3 Exercise persistence, concurrency, schema and catalog checks and record the audit.

## Repeat the recovery checks

Run `node --test tests/integration-writer-leases.test.ts tests/exact-resume.test.ts` from the checkout. Check rejection of an earlier clock, lease recovery at expiry and a delayed completion after reassignment.
