---
name: "Social Automation"
version: "1.2.0"
updated: "2026-12-21"
description: "Draft, schedule and verify authorized Postiz campaigns with account-specific copy, delivery reconciliation and privacy-aware reporting."
---

# Social automation via Postiz

## Decide the scope

- Consider a draft for a product launch, major feature or verified milestone. Routine fixes and internal changes rarely warrant a post.
- A deployment alone grants no publishing authority. Keep drafts local until the user authorizes external writes for the relevant accounts, audience, content and timing.
- Respect existing authorization. Pause only affected destinations when scope or account identity is unclear.

## Discover accounts and capabilities

- Confirm the approved Postiz instance and public API base from deployment configuration. Do not infer the public API URL from a dashboard URL.
- For the [public API](https://docs.postiz.com/public-api/introduction), send the API key directly in the Authorization header over HTTPS. Keep credentials server-side and redact headers from logs.
- Call [GET /integrations](https://docs.postiz.com/public-api/integrations/list) relative to the configured public API base. Match organization, provider, account and integration ID. Exclude disabled or disconnected entries.
- Discover available [MCP tools](https://docs.postiz.com/mcp/introduction) at runtime. Confirm input schemas and granted scopes before use. Keep MCP authentication separate from REST configuration.

## Prepare content and timing

1. Verify each claim against release evidence and approved public sources. Use concise original copy and a working canonical link.
2. Adapt copy per channel. For X, check [weighted length](https://docs.x.com/fundamentals/counting-characters). For LinkedIn, lead with the reader benefit. For Reddit, check community promotion rules.
3. Use only permitted mentions, tags and assets. Review image crops, text legibility, accessible descriptions and preview metadata. Exclude private dashboards and personal data.
4. Plan launch times in the audience's time zone. Convert approved timestamps to UTC and check daylight-saving boundaries. Stagger only the requested channels.
5. Reserve a unique delivery key per campaign, revision, destination and slot. Check existing schedules and recent publications before submission.

## Postiz request shape

Local [create-post](https://docs.postiz.com/public-api/posts/create) fixture for Threads. Replace the example integration and date before authorized use. Even saving a remote draft writes to the service.

```json
{
  "type": "draft",
  "date": "2030-01-01T12:00:00.000Z",
  "shortLink": false,
  "tags": [],
  "posts": [
    {
      "integration": { "id": "fixture-threads" },
      "value": [{ "content": "Explore the release notes at https://example.org/news", "image": [] }],
      "settings": { "__type": "threads" }
    }
  ]
}
```

- Use `POST /posts` under the configured public API base. Validate provider-specific settings and media requirements for the installed version.
- For approved scheduling, use `type: schedule` with a future UTC date. Use `now` only for an expressly authorized immediate release.
- For media, use the documented upload operation and returned attachment identifiers and paths. Confirm the destination preview independently.

## Reconcile delivery

- Record the response identifiers per destination. An accepted request establishes submission only. Preserve the distinction between queued, published, failed and unknown outcomes.
- Use [GET /posts](https://docs.postiz.com/public-api/posts/list) with a bounded date range. Match identifiers and integration. Inspect state, notes and release URL. A community URL may be a fallback.
- On timeouts or partial success, check provider history before any retry. Never resubmit a successful destination. Escalate unresolved ambiguity instead of creating duplicates.
- For outages, inspect authorized service health, quotas and redacted diagnostics. Restart infrastructure only within operational authority. Reconcile outstanding schedules after recovery.

## Verify and measure

- After the scheduled time, verify the actual post on each authorized destination. Check account, audience, timestamp, complete text, media and the final link destination.
- Use [Playwright screenshots](https://playwright.dev/docs/screenshots) where permitted. Mask private data. Report inaccessible posts as unverified.
- Correct an existing post within scope when possible. Treat deletion, reposting or audience expansion as separate actions subject to authorization.
- Emit `social_post_published` once per confirmed destination when analytics policy permits. Record campaign, channel and timing without personal identifiers or credential-bearing URLs.
- Compare referrals and engagement over consistent intervals. Record missing metrics separately from zero engagement.
