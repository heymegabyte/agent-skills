---
description: "Build and verify a multi-tenant SaaS from an authorized product brief."
argument-hint: "<one-line-description-of-the-saas>"
disable-model-invocation: true
---

# Build a SaaS from a brief

Treat `$ARGUMENTS` as the requested product outcome. Follow [the implementation process](process.md) and the [site guidance](../15-site-generation/SKILL.md). Do not grant tool permissions or choose a provider by embedding them in the command.

## Scope and ownership

1. Identify the customer, primary job, revenue model, required data, region, accessibility needs and measurable success condition. Distinguish confirmed facts from assumptions.
2. Inspect the existing project, approved template and shared components. Define tenant boundaries, memberships, roles, migration and rollback before adding data.
3. Capture acceptance criteria in OpenSpec. Give each independent change one owner through tests and verification. Apply [provider roles](../rules/agent-provider-policy.md). Independent reviewers return findings to that owner.

## Architecture

- Use React 19, Vite, TanStack Router and `@theme.tools/ui`. Keep reusable components in the shared repository. Render public routes for search and keep private content out of caches and sitemaps.
- Use Cloudflare Workers and Hono. Validate input with Zod. Scope every lookup and mutation to the authenticated tenant, including background jobs, storage keys, exports and search results.
- Use Drizzle with the approved D1 or Neon database. Retain compatible auth where required, otherwise use Better Auth. Verify cross-tenant denials, membership revocation and recovery.
- Use Stripe Billing and Link for paid subscriptions unless the brief specifies another authorized rail. Test signature checks, duplicates, delayed delivery, cancellation and failed payments using test credentials. Reconcile entitlements on the server.
- Use Amazon SES for transactional email and Listmonk for bulk campaigns. Exercise templates in a delivery sink. Validate anti-abuse tokens on the server and respect consent.
- Add storage, queues and AI retrieval only for concrete workflows. Bound retries and model spend. Keep management credentials out of the Worker. Record sanitized failures and trace IDs.

## Journeys and release

- Build the promised public pages, onboarding, core workflow, account and team settings, billing, help, data controls and appropriate operations views. Do not fabricate customer claims or public availability.
- Apply [feature flags](../rules/feature-flags.md). Exercise disabled and enabled behavior in isolated tenants. Verify authorization at the handler even when the UI hides a control.
- Test from the homepage through completion, including denied, empty, error and recovery states. Check direct URLs, metadata, responsive screenshots, keyboard access and performance.
- Reuse existing bindings. Confirm target account, deployment owner, version, rollback and applicable approvals before provisioning or releasing. Follow [delivery checks](../rules/production-delivery-closure.md).
- Report the tested revision, route inventory, evidence by gate, release state, running version and unresolved dependencies. Distinguish a successful build from a verified customer journey.
