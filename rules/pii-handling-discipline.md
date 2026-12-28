---
last_reviewed: 2026-12-21
superseded_by: null
name: "pii-handling-discipline"
priority: 2
pack: "backend"
triggers:
  - "pii"
  - "personally identifiable"
  - "audit log"
  - "email hash"
  - "sha-256"
  - "gdpr"
  - "login attempt"
  - "security event"
  - "deletion_audit"
  - "payment_events"
paths:
  - "drizzle/**"
  - "src/worker/**"
  - "workers/**"
  - "scripts/migrate*"
  - "**/schema.ts"
---

# PII Handling Discipline

Collect only the audit fields needed to verify an event and define how to protect, retain and erase each identifier.

## Minimize audit records

- Define the event purpose and an allowlist of columns before collecting identifiers. Exclude raw requests, credentials, free text and direct identifiers from logs.
- Prefer a request ID when no lookup by person is required. Restrict access to IDs, timestamps, IP data, browser details and provider references that could identify someone.
- Treat linkable hashes as personal data. Removing a profile does not establish anonymity. Apply the [GDPR identifiability test](https://gdpr-info.eu/recitals/no-26/) in context.
- Use a separate, access-controlled operational store for data needed to deliver a service. Keep credentials and session tokens out of analytics and audit metadata.

## Structured events

| Surface | Minimum useful evidence |
| --- | --- |
| Login attempts and failed authentication | Timestamp and outcome. Add an approved identifier only for a justified correlation need. |
| API key creation and admin actions | Operation, principal reference and result. Omit credentials. |
| Payments and webhook delivery | Provider event reference and processing outcome. Omit card details and destination addresses. |
| Security events | Category and severity. Collect a pseudonymous network identifier only if necessary. |
| Deletion requests | Request ID, timestamps, state and verified operation outcomes. Keep contact details separate. |

## D1 and TypeScript

- Use [the utility](../template/utils/scrub-pii.ts) for approved legacy SHA-256 columns. Its digests are deterministic and unsalted. Apply access controls and retention to them.
- The local email policy trims and lowercases addresses. Verify that the account system treats those variants as equivalent before adopting this convention.
- IP normalization trims and lowercases text. Equivalent IPv6 spellings may still differ. Validate addresses before processing.
- Pass a fresh, flat allowlisted object and explicit field list to `await scrubPii(row, fields)`. Unlisted data passes through, including nested objects. Never spread a raw request into an audit record.
- Selected nullish values are omitted. Unsupported types, blank values and conflicting columns reject the operation. Reject the event or report a fixed diagnostic without logging the input.
- Free-text masking recognizes common formats only. Prefer controlled event names and reason codes over attempting to sanitize arbitrary messages.
- Bind values in prepared statements. Allowlist field names separately and never interpolate request keys into SQL.
- Follow the [audit examples](../reference/pii-handling-discipline.md) for D1 bindings, review checks and retention.

## Erasure and retention

- Document purpose, lawful basis, owner, deletion trigger and any applicable exception for each class of data. Review service providers, replicas, exports and backups.
- [GDPR Article 5](https://gdpr-info.eu/art-5-gdpr/) requires storage limitation and accountability. Set a justified schedule for each record class. A single period cannot cover every purpose.
- Evaluate linkable audit data during [erasure review](https://gdpr-info.eu/art-17-gdpr/). Preserve only necessary records under a documented basis, restrict their use and revisit holds.
- Test expiry, missing evidence and recovery from backup. Follow [the deletion workflow](../reference/right-to-deletion.md) and [compliance guidance](compliance.md).
