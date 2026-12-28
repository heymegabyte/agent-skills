---
last_reviewed: 2026-10-04
superseded_by: null
name: "account-entitlements"
priority: 2
pack: "ai"
triggers:
  - "promo credit"
  - "promotional credits"
  - "cloud session"
  - "claim credit"
  - "plan entitlements"
  - "expiring credits"
paths:
  - "rules/model-routing.md"
  - "agents/cost-estimator.md"
  - "agents/resource-broker.md"
---

# Account Entitlements

Use verified benefits for authorized work before they expire. Access to a dashboard alone grants no spending authority.

## Spend order

1. Prefer expiring promotional credit when the workload qualifies and the grant covers its expected cost.
2. Check included quota and prepaid balances against expiry, service scope, region and remaining allowance.
3. Use metered capacity only within explicit budget, provider and data-handling limits. Check overage settings first.

## Inventory and routing

- Verify the active account and current terms through approved billing evidence. Record only a non-sensitive reference, verification date, claim deadline, expiry and restrictions.
- The historical Claude cloud promotion ending 2026-11-04 is expired. Do not count it as available credit or a quota fallback.
- Never distribute work across accounts to evade limits. Check [[agent-provider-policy]], [[model-routing]] and [[opus-quota-fallback]] before selecting capacity.

## Maintenance

- Keep account-specific balances in restricted records. Remove expired entries from active inventory and retain required audit history.
- Confirm benefit application and remaining spend after the run. Report absent or delayed billing data as unverified.
