## Purpose

Explain how the trusted host supplies exact check source and revision-specific dependency excerpts for independent review.

## ADDED Requirements

### Requirement: Document trusted-host review context in one appended section

`control-plane/RUNTIME.md` SHALL retain its original bytes as an exact prefix and end with one new concise headed Markdown section containing all five exact terms together: `reviewContext`, `external check`, `exact check source`, `commit-qualified dependency excerpts`, and `stdin`. The section SHALL explain how a trusted host supplies the exact check source and commit-qualified dependency excerpts for an external check through `reviewContext`.

#### Scenario: Appended review context section is reviewable

- **GIVEN** the original `control-plane/RUNTIME.md` and the trusted host's evidence for the prior stdin verification
- **WHEN** the host-approved Bun documentation check is applied and the appended section is reviewed against that evidence
- **THEN** the original document is an exact byte prefix followed by one concise headed section containing all five exact terms together
- **AND** the section explains what the trusted host supplies through `reviewContext` and confines the example to the three observed parsed-payload paths and the known wrapper source, using source paths without hardcoded revisions
- **AND** It SHALL ground repository claims in local code and limit the prior stdin verification example to the three observed parsed-payload paths and the known wrapper source. Source paths SHALL appear without hardcoded Git revisions, with commit qualification attributed to the trusted host's supplied evidence.
