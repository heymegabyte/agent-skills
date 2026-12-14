# Service routing checklist

For each server, record its stable ID, owner, official source, endpoint, protocol version, transport, authentication, user-delegation mode, data sensitivity, paid or destructive effects, profiles, exact tool allowlist, timeout class, direct endpoint protection, monitoring, and rollback route.

An inventory record starts with no grants. This includes public GitHub MCP endpoints and repositories: discovery may justify review, but it must not attach the server to a portal, expose tools in a profile, or generate a client entry. Authorization begins only with an explicit canonical registry grant backed by live positive and forced-negative checks.

Prefer a vendor's authenticated hosted MCP when its permission model is adequate. Retain a custom server when it adds product-specific behavior, stronger safety, preview/commit semantics, idempotency, or a narrower schema.

Do not remotely wrap a stdio server merely to reduce local process count. First establish authenticated Streamable HTTP, workload isolation, bounded credentials, audit, health, deployment ownership, and a rollback plan.

Installers consume the exact host/client manifest selected by the canonical generated index and verify its source digest or revision before merging. They preserve unrelated entries and local singletons, fail closed on selector or digest drift, and never fall back to a broader endpoint.

Do not retire the predecessor because the replacement exists in source or passed one canary. Require live receipts from every named consumer showing the pinned manifest, [protocol readiness](architecture.md#protocol-readiness), discovery and allowed behavior, expected denial, failure handling, and usable rollback; retain the predecessor until that matrix is complete.

## Verify writes and review credentials

1. Match the caller, project, resource and intended mutation to the approved grant. Prefer a scoped interactive connector. For an infrequent gap, use the project's API on demand without adding a permanent connector.
2. Keep write capability separate from approval for a particular action. A supported operation, discovered tool or stored credential cannot authorize a new project or override a denial.
3. Capture current state. Check the intended workflow using a reversible fixture. Verify the result by reading it back, test denial outside the grant with a safe fixture, then restore the fixture.
4. After the working path passes, review latency, repeated manual steps and unused grants. Record the credential owner, broker reference, expiry, consumers and rotation trigger without storing secret values.
5. When rotation is due and authorized, provision a scoped replacement, verify each consumer, retire the old credential and confirm revocation. Follow incident procedures immediately for suspected exposure. Never restore a compromised credential.
