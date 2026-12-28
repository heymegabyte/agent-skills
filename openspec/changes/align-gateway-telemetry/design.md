## Evidence and design

- Preserve [W3C trace context](https://www.w3.org/TR/trace-context/) for supported version 00, generating independent child span IDs. Encode [baggage](https://www.w3.org/TR/baggage/) and omit untrusted metadata.
- Validate [OTLP responses](https://opentelemetry.io/docs/specs/otlp/) including partial rejection. Preserve unknown outcomes for unrecognized bodies.
- Keep [PostHog usage](https://posthog.com/docs/llm-analytics/installation/manual-capture) distinct from estimates. Follow [consent defaults](https://developers.google.com/tag-platform/security/guides/consent) and separate scheduling from [provider prices](https://api-docs.deepseek.com/quick_start/pricing).
- Use standalone JavaScript for plugin captures where Node cannot strip TypeScript. Compare real output from both launchers and verify the capture includes the journal module.
