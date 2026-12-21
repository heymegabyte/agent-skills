## Purpose

Verify search hits against the checked-out revision and reject incomplete model output before using it for ranking or classification.

## ADDED Requirements

### Requirement: Bind search evidence to source bytes

The query helper SHALL reserve verification metadata for local checks and require an unambiguous document in the requested result window.

#### Scenario: Conflicting or untracked source

- **WHEN** the claimed path is duplicated, missing from the revision or inconsistent with the checkout
- **THEN** the helper cannot issue verified evidence

#### Scenario: Malformed server reply

- **WHEN** a search reply lacks its hits list or supplies verification metadata
- **THEN** no server-provided verification claim reaches the caller

### Requirement: Validate local model responses

The RTX helper SHALL validate response identity, completion, schema and numeric integrity before returning success.

#### Scenario: Wrong or partial response

- **WHEN** the model differs, generation is incomplete or the vector cannot be normalized
- **THEN** the invalid response cannot produce a successful classification or ranking
