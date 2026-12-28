## Why

A website request combining Stripe Checkout and social login hides payment guidance from the prompt hook. The words occur separately in several rules and skills.

## What Changes

- Add the [Stripe Checkout](https://docs.stripe.com/payments/checkout) product name to the payments rule.
- Verify the visible prompt hook output for both routing budgets with real catalog metadata.

## Capabilities

### New Capabilities

- `route-stripe-checkout` keeps the payment reference visible on compound website requests.

## Impact

Only payment trigger metadata and offline route tests change. Provider selection, payment authority, routing budgets and priorities stay unchanged.
