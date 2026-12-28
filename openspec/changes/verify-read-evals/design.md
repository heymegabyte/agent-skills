## Decision

Six sets of offline GET fixtures exercise discovery, normal output, query serialization and two failure modes. The standard and hardened variants deliberately share cases where their input contracts match.

Use the recording server from tests/recording-server.mjs. Every non-discovery case checks the exact method and URL, one intercepted request, result type and body. All examples are synthetic. They establish local behavior only.

## Section research

### mcp-servers/bitwarden-mcp/evals/catalog.json

- Lines 1–3. Bind this fixture to the base handler. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–14. Check the registered count floor and named read tools before any request. [Bitwarden Public API](https://bitwarden.com/help/public-api/), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 15–37. Keep empty lists distinct from failures. No group members or secrets are represented. [Bitwarden Public API](https://bitwarden.com/help/public-api/), [Groups](https://bitwarden.com/help/about-groups/).
- Lines 38–62. Use a synthetic group identifier and assert the returned label. [Bitwarden Public API](https://bitwarden.com/help/public-api/), [Groups](https://bitwarden.com/help/about-groups/).
- Lines 63–64. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/bitwarden-mcp/evals/parameters.json

- Lines 1–3. Bind this fixture to the base handler. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–29. Pin the two UTC boundaries and their escaped colon separators. [Event logs](https://bitwarden.com/help/event-logs/), [Bitwarden Public API](https://bitwarden.com/help/public-api/), [URL serialization](https://url.spec.whatwg.org/).
- Lines 30–54. Use a synthetic cursor to distinguish a plus sign from a space and retain the next page marker. [Bitwarden Public API](https://bitwarden.com/help/public-api/), [URL serialization](https://url.spec.whatwg.org/).
- Lines 55–56. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/bitwarden-mcp/evals/errors.json

- Lines 1–3. Bind this fixture to the base handler. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–25. A missing group must remain a tool error even with a readable body. [Bitwarden Public API](https://bitwarden.com/help/public-api/), [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 26–45. Return the mocked throttle once without retrying. [Event logs](https://bitwarden.com/help/event-logs/), [HTTP 429](https://www.rfc-editor.org/rfc/rfc6585#section-4), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 46–47. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/posthog-mcp/evals/catalog.json

- Lines 1–3. Supply the project or environment in each request. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–14. Check the registered count floor and named read tools before any request. [PostHog API](https://posthog.com/docs/api), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 15–39. Pin the project collection route and verify an empty page. [PostHog API](https://posthog.com/docs/api), [Feature flags](https://posthog.com/docs/feature-flags).
- Lines 40–65. Preserve an inactive flag and the numeric detail path. [PostHog API](https://posthog.com/docs/api), [Feature flags](https://posthog.com/docs/feature-flags), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 66–67. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/posthog-mcp/evals/parameters.json

- Lines 1–3. Supply the project or environment in each request. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–31. Check zero offset, reserved characters and UTF-8 in a single search value. [PostHog API](https://posthog.com/docs/api), [Feature flags](https://posthog.com/docs/feature-flags), [URL serialization](https://url.spec.whatwg.org/).
- Lines 32–58. Use the environment route. Require explicit false and zero and an escaped event name. [PostHog API](https://posthog.com/docs/api), [Events](https://posthog.com/docs/data/events), [URL serialization](https://url.spec.whatwg.org/).
- Lines 59–60. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/posthog-mcp/evals/errors.json

- Lines 1–3. Supply the project or environment in each request. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–28. Check the missing flag status and preserve the synthetic error detail. [PostHog API](https://posthog.com/docs/api), [Feature flags](https://posthog.com/docs/feature-flags), [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 29–51. Reject the throttled event result without swallowing its detail. [PostHog API](https://posthog.com/docs/api), [Events](https://posthog.com/docs/data/events), [HTTP 429](https://www.rfc-editor.org/rfc/rfc6585#section-4), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 52–53. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/stripe-mcp/evals/catalog.json

- Lines 1–3. Bind this fixture to the base handler. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–14. Check the registered count floor and named read tools before any request. [Subscription lists](https://docs.stripe.com/api/subscriptions/list), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 15–39. An empty filter set must leave the collection URL free of a query suffix. [Subscription lists](https://docs.stripe.com/api/subscriptions/list), [Pagination](https://docs.stripe.com/api/pagination).
- Lines 40–79. Require a bounded status filter, the synthetic subscription result and the next-page indicator. [Subscription lists](https://docs.stripe.com/api/subscriptions/list), [Pagination](https://docs.stripe.com/api/pagination).
- Lines 80–81. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/stripe-mcp/evals/parameters.json

- Lines 1–3. Bind this fixture to the base handler. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–34. Preserve the nested inclusive and exclusive time bounds as bracketed parameters. [Subscription lists](https://docs.stripe.com/api/subscriptions/list), [URL serialization](https://url.spec.whatwg.org/).
- Lines 35–63. Send one forward cursor with the requested page size and explicit status. [Subscription lists](https://docs.stripe.com/api/subscriptions/list), [Pagination](https://docs.stripe.com/api/pagination).
- Lines 64–65. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/stripe-mcp/evals/errors.json

- Lines 1–3. Bind this fixture to the base handler. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–29. Capture the current integer-only input contract and verify an upstream rejection for an oversized page. [Subscription lists](https://docs.stripe.com/api/subscriptions/list), [Stripe errors](https://docs.stripe.com/api/errors), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 30–52. A synthetic throttle must not count as a successful empty page. [Stripe errors](https://docs.stripe.com/api/errors), [Stripe rate limits](https://docs.stripe.com/rate-limits), [HTTP 429](https://www.rfc-editor.org/rfc/rfc6585#section-4), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 53–54. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/bitwarden-hardened-mcp/evals/catalog.json

- Lines 1–3. Bind this fixture to the hardened handler. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–14. Check the registered count floor and named read tools before any request. [Bitwarden Public API](https://bitwarden.com/help/public-api/), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 15–37. Keep empty lists distinct from failures. No group members or secrets are represented. [Bitwarden Public API](https://bitwarden.com/help/public-api/), [Groups](https://bitwarden.com/help/about-groups/).
- Lines 38–62. Use a synthetic group identifier and assert the returned label. [Bitwarden Public API](https://bitwarden.com/help/public-api/), [Groups](https://bitwarden.com/help/about-groups/).
- Lines 63–64. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/bitwarden-hardened-mcp/evals/parameters.json

- Lines 1–3. Bind this fixture to the hardened handler. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–29. Pin the two UTC boundaries and their escaped colon separators. [Event logs](https://bitwarden.com/help/event-logs/), [Bitwarden Public API](https://bitwarden.com/help/public-api/), [URL serialization](https://url.spec.whatwg.org/).
- Lines 30–54. Use a synthetic cursor to distinguish a plus sign from a space and retain the next page marker. [Bitwarden Public API](https://bitwarden.com/help/public-api/), [URL serialization](https://url.spec.whatwg.org/).
- Lines 55–56. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/bitwarden-hardened-mcp/evals/errors.json

- Lines 1–3. Bind this fixture to the hardened handler. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–25. A missing group must remain a tool error even with a readable body. [Bitwarden Public API](https://bitwarden.com/help/public-api/), [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 26–45. Return the mocked throttle once without retrying. [Event logs](https://bitwarden.com/help/event-logs/), [HTTP 429](https://www.rfc-editor.org/rfc/rfc6585#section-4), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 46–47. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/posthog-hardened-mcp/evals/catalog.json

- Lines 1–3. Use the recorder’s fixed project and environment. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–14. Check the registered count floor and named read tools before any request. [PostHog API](https://posthog.com/docs/api), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 15–37. Pin the project collection route and verify an empty page. [PostHog API](https://posthog.com/docs/api), [Feature flags](https://posthog.com/docs/feature-flags).
- Lines 38–62. Preserve an inactive flag and the numeric detail path. [PostHog API](https://posthog.com/docs/api), [Feature flags](https://posthog.com/docs/feature-flags), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 63–64. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/posthog-hardened-mcp/evals/parameters.json

- Lines 1–3. Use the recorder’s fixed project and environment. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–30. Check zero offset, reserved characters and UTF-8 in a single search value. [PostHog API](https://posthog.com/docs/api), [Feature flags](https://posthog.com/docs/feature-flags), [URL serialization](https://url.spec.whatwg.org/).
- Lines 31–56. Use the environment route. Require explicit false and zero and an escaped event name. [PostHog API](https://posthog.com/docs/api), [Events](https://posthog.com/docs/data/events), [URL serialization](https://url.spec.whatwg.org/).
- Lines 57–58. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/posthog-hardened-mcp/evals/errors.json

- Lines 1–3. Use the recorder’s fixed project and environment. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–27. Check the missing flag status and preserve the synthetic error detail. [PostHog API](https://posthog.com/docs/api), [Feature flags](https://posthog.com/docs/feature-flags), [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 28–48. Reject the throttled event result without swallowing its detail. [PostHog API](https://posthog.com/docs/api), [Events](https://posthog.com/docs/data/events), [HTTP 429](https://www.rfc-editor.org/rfc/rfc6585#section-4), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 49–50. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/stripe-hardened-mcp/evals/catalog.json

- Lines 1–3. Bind this fixture to the hardened handler. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–14. Check the registered count floor and named read tools before any request. [Subscription lists](https://docs.stripe.com/api/subscriptions/list), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 15–39. An empty filter set must leave the collection URL free of a query suffix. [Subscription lists](https://docs.stripe.com/api/subscriptions/list), [Pagination](https://docs.stripe.com/api/pagination).
- Lines 40–79. Require a bounded status filter, the synthetic subscription result and the next-page indicator. [Subscription lists](https://docs.stripe.com/api/subscriptions/list), [Pagination](https://docs.stripe.com/api/pagination).
- Lines 80–81. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/stripe-hardened-mcp/evals/parameters.json

- Lines 1–3. Bind this fixture to the hardened handler. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–34. Preserve the nested inclusive and exclusive time bounds as bracketed parameters. [Subscription lists](https://docs.stripe.com/api/subscriptions/list), [URL serialization](https://url.spec.whatwg.org/).
- Lines 35–63. Send one forward cursor with the requested page size and explicit status. [Subscription lists](https://docs.stripe.com/api/subscriptions/list), [Pagination](https://docs.stripe.com/api/pagination).
- Lines 64–65. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).

### mcp-servers/stripe-hardened-mcp/evals/errors.json

- Lines 1–3. Bind this fixture to the hardened handler. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [JSON](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 4–29. Capture the current integer-only input contract and verify an upstream rejection for an oversized page. [Subscription lists](https://docs.stripe.com/api/subscriptions/list), [Stripe errors](https://docs.stripe.com/api/errors), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 30–52. A synthetic throttle must not count as a successful empty page. [Stripe errors](https://docs.stripe.com/api/errors), [Stripe rate limits](https://docs.stripe.com/rate-limits), [HTTP 429](https://www.rfc-editor.org/rfc/rfc6585#section-4), [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 53–54. Close the case array and suite object for strict parsing. [JSON](https://www.rfc-editor.org/rfc/rfc8259).
