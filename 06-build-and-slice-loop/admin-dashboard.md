---
name: "Admin Dashboard"
version: "3.0.0"
updated: "2026-12-21"
description: "Compose a React 19 admin area for tenant-scoped operations, moderation, metrics, feature flags, build critique chat and a controlled project editor handoff. Use Hono, D1 and shared theme.tools surfaces."
---

# Admin Dashboard

## Philosophy

- Give operators a short path from an issue to the relevant record, decision and audit history. Keep project editing separate from data moderation.
- Reuse the site’s React 19, Vite and TanStack Router application, shared `@theme.tools/ui` components and Hono Worker. The consumer owns routes, permissions, domain queries and content.
- Check package exports at the pinned revision. The reviewed `@theme-tools/ui` root exports `Card`, `StatCard`, `Button`, `Input`, `Badge` and `TableScrollRegion`. Import only the entrypoint resolved by the workspace.

## Architecture

Use a shared protected layout with a navigation sidebar and a mobile menu. Load heavy routes on demand. Expose each route only when the tenant has the capability and the current operator has permission.

| Route | Operator task |
| --- | --- |
| `/admin` | Review metrics and jump to pending work. |
| `/admin/feedback` and `/admin/testimonials` | Review submissions, record decisions and inspect earlier actions. |
| `/admin/posts` | Review D1-backed drafts and compare revisions using the [editor guide](rich-text-editor.md). |
| `/admin/webhooks` | Inspect delivery status, processing time and a redacted event reference. |
| `/admin/subscribers` | Check consent and subscription state. Respect unsubscribe and suppression records. |
| `/admin/feature-flags` | Inspect stage, rollout and audience. Start new features disabled with zero rollout and an experimental stage. |
| `/admin/chat` | Discuss a specific build critique and follow its evidence links. |
| `/admin/editor` | Open the authorized project in the configured external editor. |

Use `/api/admin/*` for structured data and commands. Keep server-only code in Worker handlers. Use the same authorization policy for SSR loaders, direct API calls, downloads and background jobs.

## Auth protection

1. Use the project’s verified [Better Auth session in Hono](https://www.better-auth.com/docs/integrations/hono). Retain an existing supported identity integration where required. Derive actor, active tenant and [membership permissions](https://www.better-auth.com/docs/plugins/organization) on the server.
2. Register checks before handlers for the exact `/admin` and `/api/admin` roots and descendants. A [TanStack Router guard](https://tanstack.com/router/latest/docs/framework/react/guide/authenticated-routes) improves navigation. Independently authorize every Worker read and write.
3. Redirect unauthenticated page visits to sign-in with a validated local return path. APIs return 401 without a session and 403 for insufficient capability. Scope record queries to the active tenant and return 404 for inaccessible records.
4. Require explicit server-side origin and request validation for cookie-authenticated mutations. Check [Hono CSRF middleware coverage](https://hono.dev/docs/middleware/builtin/csrf) for each content type. Validate params, JSON and allowed actions with Zod 4.
5. Keep sessions out of URLs. Use `Cache-Control: private, no-store` for sensitive responses. Clear client data, pending requests and chat state on logout or tenant change.

## Dashboard overview

- Retrieve user count, pending feedback and testimonial counts, settled donation totals and five recent webhook summaries. Use a [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch) with the same authorized tenant and time window for each query.
- Sum integer minor units by currency. Account for refunds consistently with the billing report. Display distinct states for zero, unavailable data and failed loads. Never combine currencies in one total without an explicit conversion policy.
- Use `<StatCard label="Pending feedback" value={String(count)} />` after validation. Link each metric to a filtered view with the same scope. Include the reporting window, time zone and last refresh.
- Order webhook summaries by processing time and a stable ID. Exclude raw payloads from the overview. Use [data tables](data-tables.md) for bounded pagination, filtering and exports.

## Content moderation

### Feedback review

- List pending feedback newest first, 50 records per page. Display author, submission time, content and status. Expose explicit Approve and Reject actions. Retain drafts and show a retry path when a request fails.
- Submit the decision, expected revision and a request ID. Validate the decision as `approved` or `rejected`. Bind server-derived tenant and actor. This example assumes a revisioned feedback table with moderation metadata.

```sql
UPDATE feedback
SET status = ?1, reviewed_by = ?2, reviewed_at = CURRENT_TIMESTAMP,
    revision = revision + 1
WHERE tenant_id = ?3 AND id = ?4 AND status = 'pending' AND revision = ?5
RETURNING id, status, revision;
```

- Check for a returned row. For a stale pending review, return 409 and reload the current state. Persist the audit entry once per successful transition, for example with a database trigger over the changed row. Replaying the same request must not create another decision.
- Refresh the count and queue after acceptance. Move focus to the next review item and announce the result. Test two moderators deciding the same item concurrently.

### Testimonial moderation

- Apply the same tenant, role and revision checks. Verify publication consent separately. Show the public excerpt and approved attribution before approval.
- Publish only approved, consented records. Remove withdrawn items from the public view and invalidate the relevant cached content. Verify both the homepage and its source data after a change.

## Embedded AI editor

- When enabled, open the project’s verified bolt.diy deployment at `editor.projectsites.dev` or the configured approved origin. Resolve the project from the authorized tenant. Validate the mapping and editor access before showing the handoff.
- Prefer a dedicated editor session. Embed only if both sites explicitly permit framing. Give the [iframe](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe) a descriptive title, a restricted sandbox and a compatible CSP. Grant only required browser capabilities.
- Provide a direct link for blocked frames and mobile devices. Never send session data in a query string. Validate the exact message origin and sender when integrating frame events.
- Treat edits as proposed repository changes. Preserve review, build, test and deployment controls. Verify the workspace mapping before enabling write access.

## Design

- Use shared dark theme tokens, cyan focus indicators and readable text labels for status. Keep destructive actions distinct. Honor reduced motion and forced colors.
- Use [React server rendering](https://react.dev/reference/react-dom/server) for the initial authorized view when appropriate. Preserve the authenticated layout during loading and handle expired sessions explicitly.
- Verify sidebar and mobile navigation, keyboard controls, narrow table overflow, empty queues, errors, pending actions, focus recovery and status announcements. Retain record labels when rows collapse into cards.

## AI chat interface for build critiques

### Features

- Show the latest authorized critique as the first thread item with the build ID, time, severity, evidence and affected routes. Offer follow-up questions and separate threads per release.
- Persist bounded history in D1 by tenant, release, thread and authorized participant. Render Markdown using the shared safe renderer. Keep raw HTML disabled and validate outgoing links.
- Make critique chat advisory. A model response cannot approve moderation, trigger deployments or run administrative operations.

### Implementation

1. Accept `POST /api/admin/chat` with thread ID, release ID, unique message ID and bounded user text. Authorize access, validate the request and load the critique plus ordered history from D1.
2. Persist the new user turn once. Build the request from trusted system guidance, the relevant critique, prior turns and the new message exactly once. Treat build logs and user content as untrusted data. Exclude secrets and unrelated tenant records.
3. Use the deployed product’s approved server-side AI route. For a configured Claude integration follow the [Messages API](https://platform.claude.com/docs/en/api/messages/create) with a supported model, bounded output, timeout and cancellation. Keep internal development CLI routing separate.
4. Validate returned content blocks and finish status. Persist assistant text with source references and a completion state. Show partial, unavailable and retry states without duplicating a turn. Record redacted latency and error telemetry.
5. Test a follow-up that depends on the latest message, retries after interruption, empty history, inaccessible releases and a tenant switch during streaming.

### Quick actions panel

- Offer a scoped [Cloudflare purge](https://developers.cloudflare.com/cache/how-to/purge-cache/) and a predefined [Playwright run](https://playwright.dev/docs/test-cli) through separately authorized server jobs. Show target, impact, confirmation, job status and audit reference.
- Link to the latest [Lighthouse report](https://developer.chrome.com/docs/lighthouse/overview) and the tenant’s PostHog dashboard. State the release and report time. Disable unavailable integrations with an explanation.

### Post-build notification

- For authorized deployment notifications, enqueue one transactional [Amazon SES](https://docs.aws.amazon.com/ses/latest/dg/send-email-api.html) message per release and recipient. Use the configured recipient list, record delivery state and deduplicate retries.
- Include a signed-in dashboard link without embedded credentials. Mark CRITICAL findings as launch blockers or post-release incidents, WARNING as corrective work and INFO as optional improvements.
- Verify the recipient scope, release link, suppression handling and retry behavior in a test environment before enabling delivery.
- Recheck notification recipients when the queued job runs. Suppress delivery to revoked users and test role changes between enqueue and dispatch.
