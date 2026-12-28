# Check the scenario before observation

## Context

The single controlled registry serves a pinned package for a synthetic source and consumer pair. The caller supplies a scenario file. Its labels cannot establish that a different repository was tested.

## Decisions

- Keep the two simulated revisions and repository names in the verifier so changing a scenario cannot redefine the evidence.
- Require all eight distinct stages in any order. Check the supported scenario version first.
- Parse CLI options once and require nonblank values. Reject unsupported evidence levels at the programmatic boundary too.
- Return blocked receipts for mismatched fixture evidence. Reserve input errors for unsupported options and malformed requests.

## Risks

Intentional fixture identity changes require a matching verifier update. A controlled run still makes no live publication or adoption claim.
