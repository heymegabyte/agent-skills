## Context

An old observation does not prove the absence of newer traffic. A flag edit date cannot establish last use. Copying a Response with spread syntax loses non-enumerable properties.

## Decisions

Aggregate all observations per route and reject unknown epochs. Require independent telemetry completeness and consumer checks. Validate date inputs and preserve response status, headers and body. Keep routing metadata stable. Scope tooling to the repository owning each artifact.

## Risks

Local SQLite tests verify SQL semantics only. Require deployment-specific D1 schema checks, real usage evidence and release authority before any removal. Maintain a recovery path for state outside the Worker release.
