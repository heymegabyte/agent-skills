---
name: "compliance"
priority: 2
pack: "compliance"
triggers:
  - "agpl"
  - "copyleft license"
  - "strong copyleft"
  - "license isolation"
  - "vendor license boundary"
  - "gdpr"
  - "ccpa"
  - "lgpd"
  - "deletion request"
  - "right to be forgotten"
  - "data subject request"
  - "rtbf"
paths:
  - "concern:d1-database"
last_reviewed: 2026-12-21
superseded_by: null
---

# Compliance — license review and data deletion

Review source obligations before integrating AGPL software and verify deletion requests against applicable law before changing data.

## AGPL integration

- Inventory dependencies, modifications, notices, distribution and network use. Review the applicable license version and the interaction between components.
- The local design preference is a separate service, independently defined HTTP client and separate data ownership. Avoid importing third-party implementation code or shared schemas into proprietary apps.
- An HTTP boundary alone cannot resolve license scope. Review the [GNU guidance on separate works](https://www.gnu.org/licenses/gpl-faq.html#MereAggregation) and seek qualified advice for uncertain combinations.
- When [AGPLv3 section 13](https://opensource.org/license/agpl-3-0) applies to a modification, prominently offer remote users access to its corresponding source at no charge. Test that path before release.
- Keep service tokens in managed secrets. Preserve applicable notices and independently verify reused examples and development dependencies.

## Right to deletion

### Scope and timing

- Establish applicable law from the controller, processing and affected people. Check [GDPR Article 3](https://gdpr-info.eu/art-3-gdpr/) for establishment, targeting and monitoring criteria.
- Under [Article 12](https://gdpr-info.eu/art-12-gdpr/), respond without undue delay and within one month of receipt. Where necessary for complexity or volume, extend by up to two further months with reasons and notice within the first month.
- Apply [Article 17](https://gdpr-info.eu/art-17-gdpr/) grounds and exceptions to the actual data. Communicate refusals and available remedies. Assess [recipient notification](https://gdpr-info.eu/art-19-gdpr/) separately.
- Determine California rights, verification requirements, response periods and exceptions under [CCPA guidance](https://oag.ca.gov/privacy/ccpa). For Brazil check [ANPD guidance](https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados/direito-dos-titulares), including consent and permitted retention.
- Record applicable deadlines at intake. A 24-hour internal target does not determine statutory timing. Escalate uncertain or conflicting requirements to the responsible privacy reviewer.

### Intake

- For signed-in requests, confirm the intended account and use proportionate verification. Provide alternatives where required, including for people without accounts. Turnstile can reduce automation. It cannot establish account ownership.
- Route email requests to a verified intake queue. A subject line, model classification or sender address alone cannot authorize deletion.
- Restrict admin actions to authorized operators in the correct tenant. Log the decision by request ID. Keep an accessible intake path available when the dashboard is disabled.

### Execution and evidence

- Follow [the deletion reference](../reference/right-to-deletion.md) to bind requests to a stable subject, inventory destinations before deletion and reconcile provider outcomes.
- Use Cloudflare Workflows for durable orchestration. Confirm ownership and legal scope before destructive actions. Handle holds, timeouts, retries and partial failures explicitly.
- Verify completion by request ID and preserve a minimal decision record under [the audit policy](pii-handling-discipline.md).
- Use the approved transactional mail route for authorized receipts. Report retained data and reasons, unresolved items and contact options. Track notification delivery separately.
- Extend the deletion plan when adding a data store. Review blocked requests against deadlines and rehearse recovery using a synthetic tenant before rollout.
