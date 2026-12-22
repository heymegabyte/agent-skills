---
last_reviewed: 2026-11-11
superseded_by: null
name: "agent-readable-by-default"
priority: 2
pack: "ai"
triggers:
  - "mcp"
  - "llms.txt"
  - "agent"
  - "api"
---

# Agent-Readable By Default

Offer documented, machine-readable access for authorized tasks. Preserve the same access checks and privacy boundaries across human and automated clients.

See [[dual-reader-artifacts]], [[tool-design-as-api]], [[mcp-server-hardening]], [[ai-agent-security]], [[contract-first-ai]] and `@theme.tools/seo-geo`.

## The rule

- Inventory supported journeys. Expose scoped typed APIs or MCP tools for approved operations. Keep human consent and interactive verification where required.
- Document machine clients with supported authentication, minimum permissions, error responses, limits and retry behavior.
- Publish stable anchors and accurate JSON-LD for eligible visible public content. Keep optional `llms.txt` indexes aligned with public pages.
- Exclude drafts, private identifiers, credentials and sensitive URLs from crawlers and public metadata.
- Use a dedicated authenticated route where interactive challenges impede approved integrations. Retain WAF, authorization, rate limits and abuse controls.
- Validate inputs and outputs, minimize logs and verify side effects against durable receipts.

## Acceptance

- Test discovery with a public reader and a scoped client. Verify denied reads and writes remain denied across alternate representations.
- Check that a private response never enters a public cache. Verify cancellation, duplicate submissions and revoked grants.
- Document unsupported actions and required human handoffs. Never infer permission from a published tool description.
