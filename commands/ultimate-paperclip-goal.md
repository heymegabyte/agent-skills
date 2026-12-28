---
description: "Prepare an evidence-based Paperclip and OpenClaw goal charter for review."
argument-hint: "[project and outcome]"
disable-model-invocation: true
---

# Prepare a Paperclip goal charter

Use `$ARGUMENTS` to select the project and outcome. This command prepares a charter. It does not create issues, start agents, change infrastructure or publish content. Verify current inventory and native capabilities before proposing execution.

## Scope and evidence

- L0. Identify the host, project and access path. Confirm current access policy and bindings without copying credentials or exposing local services.
- L1. Inspect the schema and supported migration path. Preserve audit records. Require an isolated reproduction, reviewed migration and rollback before proposing database changes.
- L2. Distinguish management chat, conference input and issue comments. For an authorized fixture verify the native event, resulting issue, assigned owner and run separately. Deduplicate retries and keep unrelated projects untouched.
- L3. Discover registered OpenClaw agents, available providers and workspace policy. Verify authentication independently of installation. Apply [provider roles](../rules/agent-provider-policy.md) and identify pending approvals.
- L4. Derive account and usage counts from scoped records. Include the time window, currency, provider, missing dimensions and duplicate handling. Preserve unknown costs.
- L5. Resolve the current shared package inventory and consumer versions. Keep reusable components in `@theme.tools`. Verify builds in a clean consumer before recommending an upgrade.

## L6. Editorial release verification

1. Use [blog publishing](../skills/blog-publishing/SKILL.md) and its [release checks](../skills/blog-publishing/references/publishing-operations.md).
   Record the responsible project, host, native issue, grant, author, approval and exact revision.
2. Store real source snapshots, limitations, editorial decisions and measurements with the article.
   Provide text equivalents for charts. Use dates and structured data that describe the visible article.
3. Use the project's authorized publishing path. Reconcile uncertain writes against the release receipt before retrying.
   A topic suggestion, generated preview or successful HTTP status alone cannot establish a release.
4. Read the canonical article, index and feed twice. Check the expected revision and canonical link.
   A fresh missing slug must return 404. Preserve discrepancies and stop on stale or unrelated content.
5. For readback only, a trusted owner module can bind `createPublishedBlogReader(source)` from `bin/estate-blog-publish.ts`.
   Supply synchronous scope, approval, receipt and revision reads from independent authoritative records.
   Compare SHA-256 over the exact stored UTF-8 document and Plate JSON. Never derive approval from the article.
   The metadata-only builder refuses release output. The retired CLI exits with code 78.

## L7. Experience and observability

- Test the homepage journey at 320, 375, 768, 1024, 1440 and 1920 pixels with keyboard access, reduced motion and applicable interaction states. Record missing checks, console errors and page failures.
- Check sanitized traces, timeouts and service degradation. Apply the repository's 2,500 ms Langfuse deadline and fail-open behavior. Verify observability independently of the user outcome.

## L8. Learning and handoff

- Record reusable findings with their owner, evidence, expected benefit and acceptance check. Use [the change process](process.md) for approved implementation.
- Return a proposed goal containing the exact outcome, allowed projects and actions, exclusions, one owner per change, dependencies, release authority, negative controls and evidence required to close it.
- On resumption check the latest remote revision, native run status and previous receipts. An existing plan, a queued event or a past success cannot establish current completion.
