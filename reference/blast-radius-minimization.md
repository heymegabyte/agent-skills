# Blast radius minimization

Apply the [blast radius rule](../rules/blast-radius-minimization.md). Identify which users, data stores and external actions a bad release could affect.

## Feature-flag canary route split

Use a disabled-by-default feature flag for feature access. Workers gradual deployments split traffic between code versions independently. Confirm compatibility across both versions and check current rollout constraints.

```typescript
// Inside a handler after authentication, tenant checks and authorization.
const useNewCheckout = await isFlagOn(env, 'new_checkout_v2', user, anonId);
return useNewCheckout ? handleNewCheckout(c) : handleLegacyCheckout(c);
```

Use stable cohorts. A possible progression is 1%, 10% and 100% after explicit promotion. At each step compare failures, latency and business outcomes against control traffic. Freeze promotion on insufficient evidence, budget exhaustion or data inconsistency.

## DO-per-tenant isolation pattern

Resolve a canonical tenant after verifying membership. A Durable Object ID identifies the object, not the user's authorized tenant. Restrict access to the binding, scope shared database queries and enforce authorization for each operation.

```typescript
// verifiedTenantId comes from the server's authorization result.
const id = env.TENANT_DO.idFromName(verifiedTenantId);
const stub = env.TENANT_DO.get(id);
```

Exercise two tenants with the same resource ID, spoofed headers and revoked membership. For corruption isolate writes first. Verify the affected namespace and storage backend. For SQLite-backed objects investigate available recovery bookmarks and restoration effects. Preserve a recovery point and reconcile shared storage and external actions separately.

## Schema migration

Expand first and keep existing payment history accurate.

```sql
ALTER TABLE donations ADD COLUMN payment_method_type TEXT;
```

1. Check old readers and writers against the expanded schema. A missing value means unknown.
2. Deploy compatible writers and readers. Backfill only from authoritative records. Reconcile totals and check both code versions.
3. Retire old columns only after [the removal cadence](../rules/backwards-compatibility-removal-cadence.md), independent usage checks, backup verification and approval.

## Pre-deploy rollback verification

- Verify the deployment, active traffic split and last known healthy version for the intended Worker and environment. Match the release receipt and confirm rollback eligibility, including binding and Durable Object migration compatibility.
- Verify D1 Time Travel availability and a usable recovery point for the selected database. Check retention under the actual plan. Rehearse restoration on isolated data.
- Record the rollback owner, monitor window, error budget and stop conditions. A Worker rollback cannot undo database mutations or external payments.
