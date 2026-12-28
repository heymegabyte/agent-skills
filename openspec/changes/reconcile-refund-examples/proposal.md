## Why

The checkout reference concedes disputes on an amount threshold, turns invoice totals into cash refunds and sends unconfirmed receipts. Copying it could lose money or mislead customers.

## What Changes

- Replace unsafe handlers with scoped SQL examples and authorized provider workflows.
- Test the examples against the payments rule's schema without network access or financial side effects.

## Capabilities

### New Capabilities

- `reconcile-refund-examples` provides reproducible claim and receipt examples for refund processing.

## Impact

Checkout reference, published rule link and offline tests only. No package expansion, payment integration or change to live accounts.
