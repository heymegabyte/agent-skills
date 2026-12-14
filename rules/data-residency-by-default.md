---
last_reviewed: 2026-12-14
superseded_by: null
name: "data-residency-by-default"
priority: 2
pack: "core"
triggers:
  - "d1"
  - "r2"
  - "durable object"
  - "jurisdiction"
  - "gdpr"
  - "eu"
  - "database create"
  - "bucket create"
  - "new database"
  - "new bucket"
  - "wrangler d1"
  - "wrangler r2"
  - "smart_placement"
  - "data residency"
  - "data sovereignty"
  - "compliance"
paths:
  - "wrangler.toml"
  - "wrangler.jsonc"
  - "wrangler.json"
  - "scripts/create-*.ts"
  - "scripts/setup-*.sh"
  - "Makefile"
  - ".github/workflows/**"
---

# Data Residency / Sovereignty by Default

Propose **EU jurisdiction** for new D1 databases, R2 buckets and Durable Object namespaces. Get explicit project approval before provisioning. Record the approved scope, decision owner and rationale.

## Provider controls

- [D1](https://developers.cloudflare.com/d1/configuration/data-location/) sets jurisdiction at creation. Verify each bound ID against a current inventory.
- [R2](https://developers.cloudflare.com/r2/reference/data-location/) requires the intended jurisdiction at creation and in the Worker binding.
- [Durable Objects](https://developers.cloudflare.com/durable-objects/reference/data-location/) support restricted namespaces. Use the approved namespace consistently when creating and resolving IDs.
- [KV](https://developers.cloudflare.com/kv/concepts/how-kv-works/) can cache data globally. Review session data, analytics, backups and logs separately.
- Review Worker request processing separately with [Regional Services](https://developers.cloudflare.com/data-localization/regional-services/).

## Project decisions

- Document US or other requirements with the owner. Check applicable contracts, transfer mechanisms, workload constraints and provider availability.
- Follow [EDPB transfer guidance](https://www.edpb.europa.eu/sme-data-protection-guide/international-data-transfers_en) when assessing transfers outside the EEA.
- For regulated health data, review agreements and risk analysis with the responsible specialist under [HHS cloud guidance](https://www.hhs.gov/hipaa/for-professionals/special-topics/cloud-computing/index.html).
- Escalate unresolved requirements before creating resources. The local default and a successful policy check do not establish compliance.

## Data handling review

- Classify fields and storage locations, including event identifiers, upload metadata and cached session information.
- Review processing purposes, lawful basis, analytics choices, retention and deletion under [EDPB guidance](https://www.edpb.europa.eu/sme-data-protection-guide/data-protection-basics_en).
- Verify applicable [processor terms](https://www.cloudflare.com/cloudflare-customer-dpa/) and test [rights requests](https://www.edpb.europa.eu/sme-data-protection-guide/respect-individuals-rights_en).
- Document incident escalation, applicable notification deadlines and deletion verification with the responsible owner.

## Operational checks

- Follow [the implementation guide](../reference/data-residency-by-default.md) for approvals, CLI usage, local checks and migration review.
- Follow `[[autonomous-engineering]]` and `[[one-way-two-way-doors]]` before irreversible changes.
