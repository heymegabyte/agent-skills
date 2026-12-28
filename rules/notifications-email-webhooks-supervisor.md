---
last_reviewed: 2026-09-25
superseded_by: null
name: "notifications-email-webhooks-supervisor"
priority: 3
pack: "backend"
triggers:
  - "psnotify"
  - "novu"
  - "notification"
  - "webhook"
  - "email"
paths:
  - "concern:email"
---

# Notifications + Email + Webhooks Supervisor

Use the in-house psnotify Durable Object for the inbox, notification center and preferences. Keep Novu removed.

## When this fires

Apply to user-facing state transitions, email, push, inbox updates and webhook integrations.

## The mandate (non-negotiable)

- Route typed events through psnotify. Scope each event to the authenticated organization, authorized recipient, feature and stable event ID.
- Persist history and delivery state in the responsible Durable Object. Keep transient toasts separate from the durable record.
- Provide the bell, unread count, grouped feed, searchable history, mark-read, archive and channel preferences.
- Recheck membership, channel eligibility and consent before sending. Authorize access to every linked resource on arrival.

## Where psnotify fires

Capture meaningful build, publish, domain, AI job, billing, membership, workflow and editorial transitions.
Persist the notification intent with the business change or through a recoverable outbox. Deduplicate per event, recipient and channel.
Group noisy progress and provide the next useful action. Avoid including sensitive payloads in previews.

## Architecture (per app)

- Reuse the shared notification adapter in `@theme.tools/notifications` where available. Verify the installed API before wiring it.
- Compose the React 19 inbox and settings using `@theme.tools/ui`. Serve tenant-scoped state through the authenticated Worker.
- Validate subscriber changes and event payloads with Zod. Remove obsolete delivery addresses and invalid push subscriptions.
- Bind the Durable Object in each environment. External channel adapters have separate credentials and failure modes.

## Tooling + when to use

- Amazon SES carries transactional mail behind the psnotify adapter. Use listmonk for bulk mail and SendGrid only under the approved emergency procedure.
- Track delivery, bounce and complaint signals. Respect suppression and opt-out state. A successful send request cannot prove delivery.

- For React Email, await server-side rendering and verify both HTML and plain text. Keep delivery credentials out of UI bundles.

- Use Svix for managed customer-facing outbound webhooks. Scope endpoints to the tenant and monitor failure and replay history.

## Inbound webhooks

Apply [provider verification and durable acceptance](webhook-receiver-architecture.md) before creating a notification.
Validate endpoint ownership and never trust a recipient list supplied by an external event.

## Anti-patterns (build fail)

Reject untyped triggers, cross-tenant access, ad hoc sends outside the adapter, credentials in logs and per-feature inbox tables.

## ProjectSites.dev relevance

Inspect the current build, domain, billing and generation flows. Map missing durable transitions to the shared adapter.

## First live wiring

Test a synthetic event, duplicate delivery, unread count, mark-read persistence and channel opt-out.
Verify another tenant cannot retrieve or alter the event. Use a controlled test sink for external delivery.
