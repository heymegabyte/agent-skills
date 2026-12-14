# Verify actual fulfillment

## Why

The former duplicate check passed with no successful writes and the email test assumed an unrelated provider.

## What changes

The guide SHALL require one observable outcome for repeated sandbox events and distinguish accepted messages from delivery.

## Impact

Local tests exercise the published guide without touching a production environment.
