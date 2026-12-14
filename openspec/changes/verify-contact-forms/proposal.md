# Verify contact submissions

## Why

The guide clears drafts on any successful HTTP status, assumes mail delivery and leaves key browser checks without assertions. Repeated requests can send duplicate mail.

## What changes

Acknowledge a durable inbox entry, check the challenge result and keep the same submission ID across ambiguous retries. Separate notification delivery from receipt.

## Impact

Limit changes to the guide and its offline fixtures. No live submissions or mail.
