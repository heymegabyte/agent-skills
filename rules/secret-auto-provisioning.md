---
last_reviewed: 2026-12-14
superseded_by: null
name: "secret-auto-provisioning"
priority: 3
pack: "infra"
triggers:
  - "provision"
  - "mint token"
  - "stripe webhook secret"
paths:
  - "concern:cloudflare-workers"
---

# Secret Auto-Provisioning

Use [Secret Provisioning](secret-provisioning.md) for reconciliation first. Follow [fleet secret handling](fleet-secret-handling.md)
and [Infisical profile topology](infisical-profile-topology.md) for machine, project and environment boundaries.

## Core mandate

- Automate authorized work for a named product and environment. Determine who owns each value and what existing data depends on it.
- Only consider new material when the requirement is confirmed absent and the owner has authorized creation.
- Treat an unavailable source, uncertain destination or incomplete search as unknown. Preserve the current state and record the dependency.
- Do not infer creation authority from an installed CLI, account session, administrative role or missing configuration file.

## Recover missing provider credentials

- Check the correct project, environment, host broker, encrypted store and approved provider API first. Empty output or access denial leaves availability unknown.
- Before declaring a blocker, try the official provider console through browse.tools when appropriate. If it needs an existing login, use Browser MCP with the user's authorized Chrome profile, then cua-driver if needed. Use macOS or an approved Ubuntu desktop. Legion only delegates.
- Verify the account, tenant, project and environment. Use the provider's supported recovery or grant flow. Retrieve an authorized API token only through a protected handoff directly to the scoped vault.
- A masked key may be unrecoverable. Create a separate least-privilege credential only within existing issuance authority. Preserve active credentials. Never extract browser cookies, passwords or session tokens.
- Keep secrets out of screenshots, accessibility snapshots, tool results, logs, chat and files. If safe transfer is unavailable, request direct vault entry. Leave MFA, consent and account challenges to the user.
- Verify vault readback and a minimal authenticated request from the real consumer. Report only the outcome and any precise remaining dependency. Continue independent work.

## Tiers

### Tier 1 — New application-owned values

- Use the application's approved cryptographic facility and required format for a new, isolated deployment.
- Confirm persistence and recovery before first use. Keep separate purposes, environments and properties independent.
- Signing and session material in an existing application requires a rotation plan. Recreating it can invalidate existing sessions.

### Tier 1.5 — Data at rest

- Treat missing encryption material as a recovery incident. Preserve encrypted data and existing key references.
- Require a verified backup, tested restore, owner-approved migration and rollback plan before changing keys.
- Consult the [OWASP key management guidance](https://cheatsheetseries.owasp.org/cheatsheets/Key_Management_Cheat_Sheet.html).

### Tier 2 — Provider-managed dependencies

- Verify issuer support, resource ownership, least privilege and permitted lifetime. Use the approved provider integration within its existing authority.
- **Cloudflare** keeps deployment access outside application bindings. Preserve the separation between human administration, service access and runtime data.
- **Stripe** separates test and live environments. Keep [server keys](https://docs.stripe.com/keys-best-practices) distinct from [webhook signing secrets](https://docs.stripe.com/webhooks).
- **AI providers** keep product billing and application access separate from developer subscriptions. Preserve the [provider policy](agent-provider-policy.md).
- **GitHub** prefers appropriately scoped automation identities. Account access, repository authorization and organization approval are separate checks.
- **Amazon SES** requires [identity verification](https://docs.aws.amazon.com/ses/latest/dg/creating-identities.html). A DNS record alone cannot establish verified status.

### Tier 3 — Interactive registration

- Confirm official support for delegated registration and the authorized account. Keep consent, MFA and identity verification with the account owner.
- Review the exact application origin, callback destinations and requested permissions before registration.
- Follow [OAuth application verification requirements](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance).
- Keep browser authentication state, one-time displays and recovery information out of artifacts.

### Tier 4 — Owner decision

- Billing changes, contractual approval, identity checks and restricted features require the relevant authority.
- Provide the official console location, current status and smallest remaining decision. Continue independent checks.

## Vendor gating reality

- Missing controls can indicate a plan limit, role restriction, pending verification or an unsupported workflow.
- Confirm the reason using issuer documentation and account metadata within the authorized scope. Preserve an unavailable result when evidence is incomplete.

## Security model

### Rotation cadence

- Record the issuer policy, lifetime, rotation owner, review date and emergency contact per dependency.
- Test dependent services and recovery before retirement. Follow incident response for suspected compromise.
- Use the issuer's [rotation model](https://docs.aws.amazon.com/secretsmanager/latest/userguide/rotating-secrets.html) where applicable.

### Storage hierarchy

- Keep the approved project store authoritative. Use the host's documented encrypted recovery mechanism only within its approved scope.
- Bind only required values to the consuming runtime. Never place account administration credentials in application services.
- Keep GitHub Actions disabled by default. Avoid shared shell initialization, repository environment files and shared runner state.

### Log redaction

- Exclude values, prefixes, suffixes, lengths, private URLs and raw provider payloads from logs and model context.
- Use opaque references and status categories. Inspect synthetic failure output for accidental disclosure.

### Audit trail

- Record project, environment, purpose, issuing system, approved action, time and non-sensitive verification result.
- Track partial failures independently. Confirm recovery and owner notification before closing an incident.

## Trigger points

- During setup or deployment, compare declared requirements with available metadata. Keep planning read-only.
- Recheck authorization and current state before an approved change. A package lifecycle hook alone conveys no authority.

## Chained provisioning

- Track each external dependency separately. Mark callbacks, service health and domain verification complete only after their respective checks pass.
- Reconcile partial work before retrying. Preserve prior resources that may still serve other consumers.

## Idempotency contract

- Reuse a working binding. Stop on ambiguous results. Record recovery steps for any partial update.
- Test repeated runs with synthetic metadata, including no-op, unavailable, conflicting and interrupted states.
- Use the [shared helper contract](secret-provisioning.md#reusable-helper-pattern) for new implementations.
