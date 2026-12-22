## Why

Analytics API credentials in the caller environment also reach external helper processes.
The Google login probe, secret lookup and Worker command have no need for the two analytics tokens.

## What changes

- Resolve the sibling module without a separate path helper.
- Remove PostHog and Sentry administrative credentials from helper environments.
- Verify credential isolation, existing provider selection and Worker input with synthetic fixtures.
