---
name: "Multi-Tenant Subdomain Provisioning"
description: "Reserve tenant hostnames, verify customer DNS and certificates, isolate routing and reconcile deprovisioning."
updated: "2026-12-21"
always-load: false
---

# Multi-Tenant Subdomain Provisioning

## Choose the domain model

- For an owned hostname served directly by a Worker, use an exact Worker Custom Domain. For many managed subdomains, plan proxied wildcard DNS, a Worker Route, origin behavior and certificate coverage separately.
- For a customer-owned hostname, use [Cloudflare for SaaS](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/start/getting-started/). Check plan limits, validation methods, pricing and renewal behavior before offering it.
- A wildcard for `*.example.com` cannot cover `tenant.app.example.com`. Check the actual certificate names and [Universal SSL limits](https://developers.cloudflare.com/ssl/edge-certificates/universal-ssl/limitations/). Include the apex explicitly when needed.

## Resolve the tenant

- Parse a hostname without a port, scheme, path, credentials or wildcard. Normalize to lowercase ASCII using a standards-based IDNA parser. Reject malformed labels, IP literals, reserved names and ambiguous trailing dots.
- For managed names require exactly one permitted label under the configured suffix. Reserve the full canonical host atomically. Never infer a registrable domain from a label count.
- Use the hostname from the trusted edge request URL. Ignore untrusted forwarding headers. Look up the complete hostname before loading tenant data or selecting a script.
- Enforce tenant membership and operation permissions separately. Partition cache, storage and session keys by trusted tenant and origin. Reject unknown hosts before falling back to application content.

## Enroll a customer domain

1. Configure and verify a proxied fallback origin and SaaS target. A [Worker fallback](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/start/advanced-settings/worker-as-origin/) can use a zone-wide `*/*` route. Review unrelated traffic and exceptions before applying it.
2. Authenticate the tenant administrator. Reserve the host with a fresh unguessable claim ID. Require a claim-specific DNS challenge bound to the tenant and host before accepting the assignment.
3. Create the custom hostname via `POST /zones/{zone_id}/custom_hostnames` with supported SSL settings. Persist the returned ID conditionally on the current claim. Reconcile ambiguous outcomes by exact hostname and recorded ownership before retrying.
4. Retrieve the current object via `GET /zones/{zone_id}/custom_hostnames/{id}`. Display hostname verification instructions from `ownership_verification` or `ownership_verification_http` separately from certificate challenges in `ssl.validation_records`. Poll with bounded backoff if records are pending.
5. Coordinate cutover with the customer. Prefer prevalidation where supported. Require a traffic record pointing to the configured SaaS target. Check [apex proxying](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/start/advanced-settings/apex-proxying/) eligibility for root domains.
6. Recheck [hostname and SSL status](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/domain-support/hostname-validation/), DNS and proof. Probe HTTPS with a restricted claim-specific challenge endpoint that exposes no tenant data. Admit normal traffic only after all checks succeed.

## Persist and activate the claim

This D1 example assumes `tenants(id)` exists. Bind every value through prepared statements. Use a fresh claim ID even for a returning customer. Store timestamps as integer Unix seconds.

```sql
CREATE TABLE hostname_claims (
  claim_id TEXT PRIMARY KEY NOT NULL,
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  hostname TEXT COLLATE NOCASE NOT NULL UNIQUE,
  provider_id TEXT UNIQUE CHECK (provider_id IS NULL OR length(trim(provider_id)) > 0),
  revision INTEGER NOT NULL DEFAULT 0,
  state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','active','revoking')),
  proof INTEGER NOT NULL DEFAULT 0 CHECK (proof IN (0,1)),
  dns INTEGER NOT NULL DEFAULT 0 CHECK (dns IN (0,1)),
  probe INTEGER NOT NULL DEFAULT 0 CHECK (probe IN (0,1)),
  hostname_status TEXT NOT NULL DEFAULT 'pending',
  ssl_status TEXT NOT NULL DEFAULT 'pending',
  expiry INTEGER NOT NULL DEFAULT 0,
  CHECK (state <> 'active' OR (
    provider_id IS NOT NULL AND proof = 1 AND dns = 1 AND probe = 1
    AND hostname_status = 'active' AND ssl_status = 'active' AND expiry > 0
  ))
) STRICT;
```

A trusted verifier supplies these parameters from fresh evidence. Bound the expiry by policy and the shortest proof lifetime. Use [D1 ordered parameters](https://developers.cloudflare.com/d1/worker-api/prepared-statements/) in this order.

1. Proof, DNS and probe flags as integers, hostname status, SSL status, expiry and current time.
2. Claim ID, tenant ID, provider ID and expected revision.

The conditional update also supports renewal. Require exactly one changed row. Discard stale callbacks and re-read on conflict.

```sql
UPDATE hostname_claims
SET state = 'active', revision = revision + 1,
    proof = ?1, dns = ?2, probe = ?3,
    hostname_status = ?4, ssl_status = ?5, expiry = ?6
WHERE claim_id = ?8 AND tenant_id = ?9 AND provider_id = ?10
  AND revision = ?11 AND state IN ('pending','active')
  AND ?1 = 1 AND ?2 = 1 AND ?3 = 1
  AND ?4 = 'active' AND ?5 = 'active'
  AND ?6 > ?7;
```

For a new request bind the canonical hostname and current server time. Use an authoritative read, such as a new D1 session starting with `first-primary`. Deny access if the lookup fails or returns no row.

```sql
SELECT tenant_id FROM hostname_claims
WHERE hostname = ?1 AND state = 'active' AND expiry > ?2;
```

## Revocation and recovery

- Periodically revalidate. On proof loss or provider suspension, demote the matching claim immediately and increment the revision. Invalidate routing caches and sessions. Expiry bounds exposure when checks stop.
- For removal, move the current claim to `revoking` and increment its revision before provider cleanup. Confirm the customer removed or repointed the traffic record. Delete the matching provider hostname, verify removal and retain an audit record before releasing the reservation.
- Keep failures reserved for reconciliation. Reassignment requires fresh proof. Never treat a dangling CNAME as permission to adopt the previous tenant’s route.

## Isolate tenant code

Use Workers for Platforms for tenant-supplied code. A shared application can serve multiple tenants with authenticated data isolation alone. For authorized provisioning in a separate dispatch namespace, use the pinned Wrangler version.

```bash
pnpm exec wrangler dispatch-namespace create tenant-workers
pnpm exec wrangler deploy --dispatch-namespace tenant-workers --name tenant-script
```

Bind the namespace on the dispatch Worker. Resolve script names through the authorized tenant registry. Limit resources and use an outbound Worker for egress policy. Keep platform credentials out of customer bindings.

## Reconcile billing

Check actual provider entitlements and the approved customer contract. Keep an auditable activation and removal ledger. For metered Stripe billing use [meter events](https://docs.stripe.com/billing/subscriptions/usage-based/recording-usage-api) with stable event identifiers, deduplication and reconciliation. Test retries, cancellation and late delivery in test mode.
