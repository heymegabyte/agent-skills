## Proxy behavior

- Use [Workers request handling](https://developers.cloudflare.com/workers/runtime-apis/request/) with manual redirects and explicit header selection.
- Preserve [upstream status](https://developers.cloudflare.com/workers/runtime-apis/response/) and distinguish gateway errors and timeouts per [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html).
- Keep ingestion and asset routing distinct following [PostHog proxy guidance](https://posthog.com/docs/advanced/proxy/cloudflare).
- Require configured, trusted upstreams for server telemetry. Private upstream authentication and caller authorization belong to the deployment. Never use browser session credentials. Disable unauthenticated AI and Langfuse forwarding.
