## Purpose

Compare local rule text consistently to identify overlap across packs and suggest new homes without recommending existing owners.

## ADDED Requirements

### Requirement: Audits use complete local rule data

The commands SHALL compare rule bodies with deterministic character trigram scores and reject invalid input before reporting results.

#### Scenario: A zero score and shared membership

- **WHEN** two rules share a pack and another rule has no common trigrams
- **THEN** exclude the shared pair and include the zero scores in the eligible total

#### Scenario: A target has existing owners

- **WHEN** the user selects a rule for suggestions
- **THEN** exclude existing owners and rank remaining packs using only their rule bodies

#### Scenario: No explicit selection

- **WHEN** the default suggestion report runs
- **THEN** include only unassigned rules
