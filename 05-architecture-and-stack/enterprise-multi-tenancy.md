---
name: "Enterprise Multi-Tenancy"
description: "Design tenant isolation, authorization, provisioning, residency, audit retention and enterprise identity on Cloudflare."
updated: "2026-12-21"
---

# Enterprise Multi-Tenancy

## Tenant isolation

- Verify the caller, active organization membership and requested action on every request.
  Treat path IDs, hostnames and client claims as selectors that need authorization.
- Resolve the authorized tenant through a trusted registry containing provisioning state,
  database mapping, jurisdiction and schema version. Deny missing, ambiguous or inactive mappings.
- For database-per-tenant D1, select an existing configured Worker binding through an allowlist.
  Constructing a binding name cannot provision a database. Check [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) before scaling.
- Provision through a separate control plane. Verify the binding against the expected tenant
  before marking it ready. Never fall back to another database on failure.
- Keep the shared registry minimal. Scope object paths, cache keys, queues, search and exports by tenant.
  Test cross-tenant reads and writes with two fixtures that share a resource ID.

## Migrations and recovery

- Review versioned SQL, test a disposable tenant and canary a small cohort.
  Apply [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/) to one known target at a time.
- Record the target database ID, migration version and result. Stop a failing cohort,
  keep reads compatible across the rollout and retry only pending work.
- Test [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) within the available recovery window.
  Quiesce writes before a restore and reconcile external effects and registry state afterward.

## Authorization

- Use [Better Auth organizations](https://www.better-auth.com/docs/plugins/organization) by default.
  Preserve established identity contracts. Map provider roles to explicit product permissions.
- Example policy grants owners membership administration, billing operators invoice access,
  admins resource management, members updates to their own records and viewers read access.
- Apply resource ownership, organization state and entitlement checks on the server.
  Deny unknown decisions and policy outages. Atomically reserve scarce plan capacity.

## Audit logging and retention

- Record actor, effective user, tenant, action, resource ID, outcome, time and correlation ID.
  Minimize personal data and redact tokens, payment details and sensitive payloads.
- Persist required audit events with the mutation in a transactional outbox.
  Deliver using stable event IDs and deduplicate [queue retries](https://developers.cloudflare.com/queues/reference/delivery-guarantees/).
- For protected R2 objects, use unique keys and approved [bucket locks](https://developers.cloudflare.com/r2/buckets/bucket-locks/).
  Lock rules take precedence over lifecycle deletion. Restrict changes to lock rules and verify coverage.
- Document the retention basis per record class and tenant with the responsible reviewer.
  Separate legal holds, deletion schedules and operational telemetry. Test expiration and restore handling.

## Enterprise identity

- Verify the provider connection, domain ownership, organization mapping and session policy before enabling
  [single sign-on](https://www.better-auth.com/docs/plugins/sso). Test both invited and unauthorized identities.
- Configure [SCIM](https://www.better-auth.com/docs/plugins/scim) separately when supported.
  Test provisioning, group changes, deactivation, session revocation and delayed or duplicate updates.
- Restrict just-in-time enrollment to approved organizations and minimal roles.
  Check enterprise entitlements separately from access permissions.

## Residency

- Choose a supported [D1 jurisdiction](https://developers.cloudflare.com/d1/configuration/data-location/) at creation.
  Record the actual constraint. Location hints cannot enforce residency.
- Workers can access constrained databases from other regions. Map processing, replicas, logs,
  exports, analytics and subprocessors before promising a residency boundary.

## Rate limiting

- Key [Workers rate limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) by verified tenant and operation.
  Apply separate pre-authentication abuse controls. Return 429 with retry guidance on throttling.
- Counters are local to Cloudflare locations. Use a serialized authority such as a Durable Object
  per tenant for strict global quotas. Exercise concurrent requests and retries.

## White-label domains

- Create a [custom hostname](https://developers.cloudflare.com/api/custom-hostnames/methods/create/) with
  `POST /zones/{zone_id}/custom_hostnames`. Reserve the normalized domain for one verified tenant.
- Require hostname activation, active TLS and verified DNS routing before serving branded content.
  Reject unknown hosts. Remove stale mappings and revalidate ownership before reassignment.
- Scope themes and assets by tenant. Verify the sender domain separately with
  [Amazon SES](https://docs.aws.amazon.com/ses/latest/dg/verify-addresses-and-domains.html).

## Support impersonation

- Require a dedicated permission, documented reason, step-up check and short expiry.
  Audit start, actions and termination with both identities and the tenant.
- For retained Clerk deployments, verify the [actor context](https://clerk.com/docs/guides/users/impersonation).
  Show a persistent banner and exit control. Deny billing, credential, permission, export and deletion actions.

## Data portability and deletion

- Authorize an export job, isolate its output and recheck access at download.
  Provide a manifest and machine-readable data. Remove secrets and unrelated third-party records.
- Assess [individual portability rights](https://www.edpb.europa.eu/sme/be-compliant/respect-individuals-rights_en)
  separately from [EU Data Act switching](https://digital-strategy.ec.europa.eu/en/factpages/data-act-explained).
  Determine applicable scope, data categories, formats and deadlines with the accountable reviewer.
- Require explicit deletion authority, protect holds, revoke access and record completion across
  primary data, caches, exports, backups and processors. Document any remaining retention.

## IP allowlisting

- Trust [Cloudflare headers](https://developers.cloudflare.com/fundamentals/reference/http-headers/) only on verified ingress.
  Test direct-origin access, Worker subrequests, IPv4, IPv6 and administrative lockout recovery.
- Enforce validated tenant CIDRs alongside authorization. Isolate signed provider callbacks
  and minimal health checks from tenant routes. Avoid blanket exemptions.

## Compliance disclosures

- Publish only substantiated scope, review period and current evidence on the trust page.
  Maintain approved agreements, subprocessors and a contact for restricted reports.
- Avoid unsupported certification badges. Review [HHS guidance](https://www.hhs.gov/hipaa/for-professionals/faq/2003/are-we-required-to-certify-our-organizations-compliance-with-the-standards/index.html)
  before describing HIPAA safeguards.

## Provisioning automation

- Verify [Stripe webhook signatures](https://docs.stripe.com/webhooks) on the raw body, persist accepted events,
  deduplicate deliveries and reconcile current state when events arrive out of order.
- Track each authorized provisioning step independently. Activate only after database routing,
  permissions and entitlement checks succeed. Reconcile failed jobs before sending notifications.
