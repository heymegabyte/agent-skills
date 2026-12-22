---
last_reviewed: 2026-10-04
superseded_by: null
name: "vendor-risk-tiering"
priority: 2
pack: "core"
triggers:
  - "vendor"
  - "third party"
  - "third-party"
  - "dependency risk"
  - "vendor lock"
  - "migration plan"
  - "replacement plan"
  - "vendor tier"
  - "load-bearing"
  - "replaceable"
paths:
  - "ARCHITECTURE.md"
  - "wrangler.toml"
  - "package.json"
  - "worker/**"
  - "src/**"
---

# Vendor Risk Tiering

Every dependency is classified at integration time by outage impact, data access, migration effort and tested recovery options.

## The two tiers

### Load-bearing

- Use this tier for dependencies whose loss disrupts a critical journey, identity, data integrity or regulatory obligation.
- Include providers with a material migration or no proven substitute. Default to this tier while the impact is unknown.
- Document the boundary, recovery owner, degraded behavior, migration assumptions and tests. Avoid duplicating non-idempotent effects during failover.

### Replaceable

- Require evidence that an equivalent substitution meets data, security, cost and recovery targets. A familiar SDK or short code change is insufficient.
- Check retention, service accounts, permissions, contractual commitments and exit costs. Keep the normal approval rules for transfers and spending.

## The CF lock-in exception

- Cloudflare primitives are deliberately load-bearing under [[cloudflare-lock-in-is-leverage]]. No speculative provider substitute is required.
- Document outage behavior, platform limits, approved recovery procedures and independent restore tests. Verify the actual retention window before relying on D1 recovery.

## ARCHITECTURE.md vendor section

- Keep a Vendor Inventory in `ARCHITECTURE.md` with purpose, tier, owner, data classes, access, recovery evidence, exit estimate and review date.
- Centralize critical SDK calls behind a typed service boundary. Reuse approved shared integrations. Record an exit plan for other load-bearing vendors.
- Use [the inventory example](../reference/vendor-risk-tiering.md). Recheck the tier when stored data, pricing, permissions or customer impact change.

## Secret rotation schedule

- Prefer short-lived credentials. Apply the estate's 90-day maximum to rotatable long-lived secrets for load-bearing vendors. Track issuer restrictions and approved exceptions.
- Record an owner and due date. Follow [[secret-provisioning]] for authorization, overlap, consumer verification, rollback and retirement.
- Apply [[autonomous-engineering]] before adding or removing providers. Follow [[payments]] for money flows.
