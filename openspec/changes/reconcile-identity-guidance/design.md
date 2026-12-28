## Context

Shared examples must work without assuming account access, a particular browser version, a paid plan or a single jurisdiction.

## Decisions

Retain the routing headers and local policy defaults. Use provider-specific validation, audited identity libraries, explicit rendering boundaries and evidence from the serving release. Require measurable outcomes for approval, rejection, revocation, privacy requests and recovery.

## Risks

Offline checks cannot establish deployed headers, provider consent, billing eligibility or legal compliance. Keep those checks separate and verify only within approved scope.
