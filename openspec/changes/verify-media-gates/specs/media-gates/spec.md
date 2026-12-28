## Purpose

Account for usage rights, review evidence and retry costs before filling required media slots or approving publication.

## ADDED Requirements

### Requirement: Resolve media slots before publication

The guides SHALL prioritize authorized originals, bound generated attempts and require evidence for each required slot before release.

#### Scenario: A candidate fails review

- **WHEN** the approved attempt limit is reached or cost is unknown
- **THEN** the guides block paid retries and require a recorded failure for any unresolved required slot

#### Scenario: A provider restricts reuse

- **WHEN** a provider permits display only
- **THEN** acquisition excludes the asset from self-hosting and release checks the permitted display and attribution

### Requirement: Verify the handoff offline

Regression tests SHALL parse the documented slot, check the shared thresholds and confirm the documented local checks exist.

#### Scenario: A required validator is missing

- **WHEN** a referenced local check cannot be found in site generation
- **THEN** the offline test fails with its filename
