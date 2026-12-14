---
last_reviewed: 2026-12-14
superseded_by: null
name: 'secret-provisioning'
priority: 2
pack: 'infra'
triggers:
  - 'secret'
  - 'env var'
  - 'api key'
paths:
  - 'concern:cloudflare-workers'
---

# Secret Provisioning

Use this guide for a declared application dependency. For new values, consult [Secret Auto-Provisioning](secret-auto-provisioning.md).
Apply [fleet secret handling](fleet-secret-handling.md) on persistent hosts and [Infisical profile topology](infisical-profile-topology.md) for ownership.

## Core mandate

- Establish the authorized property, project ID, environment, destination service, consuming feature and owner before any change.
- Use the approved broker for that property. Keep host, deployment, product, test and human identities separate.
- Access only the named dependency. Keep unrelated projects, shell histories, browser sessions and CLI sign-in stores outside discovery.
- Reconcile metadata first. Preserve a live value whenever its status, ownership or recovery path is uncertain.
- Run independent work while a missing dependency is unresolved. Report the affected feature and the exact missing approval or capability.

## Detect-availability protocol

Compare the declared requirement with the project broker and destination metadata. Treat each check independently.

| Observed state | Decision |
|---|---|
| Present in both locations | Verify the binding and a permitted application health check. Leave the value unchanged. |
| Present at the destination only | Preserve it. Record a recovery gap for the owner. |
| Present in the broker only | Confirm the intended service, environment and existing authorization before distribution. |
| Confirmed absent in both | Check the issuer, ownership, lifecycle and creation authority using the companion guide. |
| Unknown, ambiguous or denied | Stop writes for this dependency. Resolve the metadata or permission issue first. |

- An empty response, timeout, wrong account or incomplete result set leaves status unknown.
- A matching name cannot establish matching values. Prefer provider version IDs, binding metadata and a bounded health check.
- Include required, optional and feature-gated dependencies separately. Keep disabled integrations dormant.

## Alias-aware gap analysis

- Trace each application reference to its documented binding, scope and declared alias. Record the mapping without values.
- Match the service, owner, environment and credential purpose. Similar spelling alone cannot establish equivalence.
- Reject collisions. Resolve an ambiguous alias in project configuration before deployment.
- Keep public origins, regions, feature flags and ordinary resource identifiers in normal configuration unless classified as sensitive.

## Per-Worker least-privilege binding algorithm

- Derive the minimal set from Worker configuration, typed environment declarations and reachable code. Review indirect references separately.
- Prefer account [Secrets Store bindings](https://developers.cloudflare.com/secrets-store/integrations/workers/) for supported workloads.
- Limit each binding to the service and environment that needs it. Keep account administration and deployment identities outside Workers.
- Use [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/) for an approved project-specific exception.
- Keep local development values isolated from production. Exclude private local configuration and generated environment files from Git.
- Confirm the running release sees the expected binding through a health result that discloses no value. Check failure handling in a disposable test environment.

## Idempotency

- Reconcile desired and observed state before a write. An unchanged, working dependency requires no update.
- Serialize changes per project, environment and binding. Recheck the current version before replacing anything.
- If the outcome is unclear, inspect the destination metadata before retrying. Preserve a record of partial completion.
- Treat storage and distribution as separate operations. If distribution fails, retain the approved recovery record and resume at the failed step.

## Never-overwrite-live-secrets discipline

- A missing local copy never authorizes replacement of an active credential. Use the issuer's approved recovery or rotation process.
- Record a rotation owner and review date for each managed credential. Confirm overlap support, consumers, verification and rollback authority.
- Validate replacement access before retiring a previous version when the issuer supports overlap. Follow incident procedures for confirmed exposure.
- A data encryption key requires a tested restore and migration plan. A signing key change can invalidate existing sessions.
- Keep test credentials and login fixtures isolated from production users and data.

## Reusable helper pattern

- Separate read-only planning, authorized application and verification. Require explicit project and environment inputs.
- Return status, non-sensitive resource references, scope, action and verification time. Exclude raw responses, values, derived fragments and screenshots.
- Test missing metadata, permission denial, alias conflicts, partial writes, failed verification and unchanged reruns with synthetic fixtures.
- Review the [OWASP secrets lifecycle](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) and [logging exclusions](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
