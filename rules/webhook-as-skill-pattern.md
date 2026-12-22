---
last_reviewed: 2026-06-29
superseded_by: null
name: "webhook-as-skill-pattern"
priority: 2
pack: "backend"
triggers:
  - "webhook skill"
  - "forge webhook"
  - "webhook integration"
  - "webhook receiver"
paths:
  - "src/worker/routes/webhook-*.ts"
  - "src/worker/webhooks/**"
  - "skills/*-webhooks/**"
  - "e2e/webhooks/**"
---

# Webhook-as-Skill Pattern

Pair a webhook integration with a provider-specific skill that documents subscription setup, verification, identity, recovery and tests.

## Module structure (invariant across providers)

- Put the portable guide in `skills/<provider>-webhooks/SKILL.md` in the consuming project. Check actual discovery before relying on it.
- Keep executable verification and dispatch in the Worker, with schemas and tested handlers per supported event.
- Maintain synthetic fixtures under `e2e/webhooks/<provider>/`. Preserve the correct media type, including forms and batched events.

## Required processing order (non-negotiable)

Authenticate the provider representation, validate the schema and tenant, then atomically store the receipt and recoverable work.
Acknowledge only after commit. Apply [the receiver contract](webhook-receiver-architecture.md) for leases and recovery.
Treat synchronous provider callbacks as a separate interface.

## Provider inventory

- Stripe, Square, GitHub, Resend and Twilio have separate [verification contracts](webhook-receiver-architecture.md).
- For Clerk use its SDK webhook verifier and the correct endpoint secret. Resend and Clerk use Svix-style delivery metadata.

- For existing SendGrid Event Webhook integrations, use its signed webhook library and public key when configured. Validate each event in the batch.

- For PostHog destinations, document the configured authentication contract. Reject unauthenticated privileged events even on recognized networks.

- For Inngest use the supported SDK serving adapter with signing configured. Its invocation contract differs from a generic event receipt.

## Hono route wiring

Use one fixed path per provider. Register size limits and verifier middleware before body validation. Keep vendor-specific response types intact.
Test the complete mounted URL including route prefixes and configured public callback path.

## Secrets

Use the environment’s approved secret store. Never place signing credentials in Wrangler `vars`.
Document names only in onboarding templates. Keep local secret files ignored and verify each environment separately.

## Verification gate

- Test valid and invalid signatures, duplicates, mismatched accounts, uncertain writes and recovery locally first.
- For authorized releases verify the deployed endpoint with a supported provider test event and isolated tenant.
- Inspect both receipt and downstream effect. Report any unavailable live checks and avoid real charges or messages.

## Zod schemas are the source of truth

Validate the envelope before selecting a typed handler. Parse known events using provider-versioned schemas and infer output types.
Treat new event types separately from malformed input. Never dispatch arbitrary event names to dynamic code.

## Idempotency is not optional

- GitHub does not automatically redeliver failed webhook deliveries. Monitor failures and reconcile missed events.
- Deduplicate on the scoped delivery identity and separately guard the business transition.

- Stripe and Square have different retry schedules. Set retention against the actual delivery and operator replay windows.

## Dead-letter queue discipline

Retain recoverable minimized work under access controls. Alert on terminal failures and audit authorized redrives.
Use a separate outcome for intentionally ignored events.

## The forge command

Check whether the active client exposes a reviewed generator. If absent, create the paired guide and modules directly.
Review generated output for missing verification, incomplete handlers, legacy secret defaults and unsupported replay assumptions.

## Drift signals (fix on sight)

Body consumption before authentication, random fallback identities, missing duplicate tests and reliance on `waitUntil()` for guaranteed work all require correction.
