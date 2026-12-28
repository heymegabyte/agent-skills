# Operational analytics fabric

The reusable event, consent, sampling, classification, correlation, redaction, destination-projection, deduplication, and bounded fail-open export contract is canonically owned by `@theme.tools/telemetry/operational-analytics-contract`. The control plane owns only environment discovery, estate-doctor projection, fleet SLO policy, and Paperclip incident-command wiring in `bin/operational-analytics.ts`.

Browser PostHog, GA4, and GTM projections transmit only after analytics consent. Sentry and Langfuse receive only destination-allowlisted, redacted operational fields. No secret value is returned by discovery or doctor reports. A missing credential is `UNVERIFIED`, never a placeholder and never proof of failure.

One stable event ID produces one destination-specific deduplication identity. Export retries are bounded to three attempts and five seconds per attempt; exhausted exporters return a local `degraded` receipt while core execution continues.

Fleet burn-rate evaluation uses a stable SLO incident key. The first breach creates one Paperclip incident assigned to `control-plane-incident-commander`; subsequent observations update the same incident and do not create duplicate repairs.
