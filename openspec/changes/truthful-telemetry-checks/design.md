## Evidence and boundaries

- Count only identified rows supplied by the caller. Missing evidence stays unknown. [Promptfoo](https://www.promptfoo.dev/docs/configuration/guide/) requires an actual evaluation to report its results.
- Protect [consent](https://developers.google.com/tag-platform/security/guides/consent) and keep [PostHog](https://posthog.com/docs/llm-analytics/installation/manual-capture) estimates separate from measured usage.
- Follow W3C [trace context](https://www.w3.org/TR/trace-context/) and [baggage](https://www.w3.org/TR/baggage/), [OTLP](https://opentelemetry.io/docs/specs/otlp/) and [Sentry envelopes](https://develop.sentry.dev/sdk/data-model/envelopes/).
- Use [Langfuse scores](https://langfuse.com/docs/evaluation/scores/data-model) and retain deployment prefixes when normalizing endpoints.
- Fleet scheduling has no authority over [provider pricing](https://api-docs.deepseek.com/quick_start/pricing). Remove unverified discount estimates.
