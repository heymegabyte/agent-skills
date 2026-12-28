## Purpose

Track delivery of RTK observations without double submission or false acknowledgments when collector responses are ambiguous.

## ADDED Requirements

### Requirement: Accurate cloud delivery outcomes

Both collectors SHALL reject ambiguous evidence before counting a submission and SHALL respect recorded attempts during preview.

#### Scenario: Malformed lookup

- **WHEN** the API returns a value other than an empty list or a single matching observation
- **THEN** fail without claiming or posting a receipt

#### Scenario: Ambiguous acknowledgement

- **WHEN** a submission has been attempted and the response is malformed or rejects a span
- **THEN** keep the claim and do not submit it again

#### Scenario: Preview

- **WHEN** a receipt already has a local claim but no visible observation
- **THEN** report pending readback without creating or changing local files
