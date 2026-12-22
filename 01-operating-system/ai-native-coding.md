---
name: "AI-Native Coding"
description: "Design reviewable changes with explicit boundaries, verified behavior, current documentation and measured resource costs."
version: "2.1.0"
updated: "2026-12-21"
---

# AI-Native Coding

## Principles

- Use names that expose meaning and units. Keep the reason for a limit beside its definition.
- Validate untrusted input at entry. Check authorization before reading tenant data. Use early returns to narrow types and handle absent values.
- Keep failure paths observable. Distinguish missing records from a storage outage and redact sensitive diagnostics.
- Verify assumptions about the backing service. Eventually consistent [Workers KV](https://developers.cloudflare.com/kv/concepts/how-kv-works/) alone cannot enforce an exact concurrent quota.

```typescript
/** Product policy for form submissions. The enforcing service owns the counter. */
const submissionWindowSeconds = 60
const maxSubmissionsPerWindow = 10
```

## Full-stack integration

1. Read the acceptance criteria and establish a failing test. Plan compatible schema changes and data recovery before migration.
2. Validate requests with shared Zod schemas. Enforce permissions in the Hono handler and scope queries to the authorized tenant.
3. Compose React screens from shared components. Verify empty, loading, permission denied, error and success states with realistic data.
4. Exercise the full journey and a negative control. Check accessible interaction, accurate public metadata and approved telemetry.
5. Update the decision record and affected instructions. Follow [release guidance](../08-deploy-and-runtime-verification/SKILL.md) for authorized deployments.

## Documentation as code

- Use OpenSpec for requirements, the README for onboarding and source comments for reasoning that the implementation cannot express.
- Confirm which instructions the active client discovered. Follow [agent neutrality](../rules/agent-neutrality.md) for native filenames, permissions and session checks.
- Keep private preferences in the approved memory scope. Check links and remove obsolete examples when moving code.

## File structure

- Group code by capability and split at an independently testable boundary. Follow the project’s file budgets, formatter and import rules.
- Use descriptive names such as `checkout-session.ts`. Use type-only imports for types erased at runtime.

## AI cost management

- Compare deterministic formatting, shared icons and CSS with generated assets. Use feature queries and a tested fallback for optional CSS.
- Estimate volume, model, billable units, retries and output size using the active plan. Record the rate source, currency and date.
- Check [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) and actual usage. Report unknown costs when plan data is absent.
- Keep development subscriptions separate from paid product inference. Follow [provider policy](../rules/agent-provider-policy.md).

## Context window management

- Start with the [router](../_router.md) and [conventions](../CONVENTIONS.md). Load relevant modules and tool definitions on demand.
- Cite file, revision and line for evidence. Reopen current source after edits and handoffs. See [context engineering](context-engineering.md).

## Ownership

This guide covers reviewable coding practice. Route implementation to skill 06, testing to 07, deployment to 08, design to 10 and SEO to 23.
