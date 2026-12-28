## Purpose

Make publication decisions traceable to evidence, verified availability and appropriate source rights.

## ADDED Requirements

### Requirement: Ground editorial decisions

The editorial rules SHALL require evidence for factual claims, confirmed image rights, documented release availability and service-area language data.

#### Scenario: Locale data is missing

- **WHEN** the only available indicator is ethnicity
- **THEN** the rule requires language evidence before automatic locale selection

#### Scenario: Source identity is known but permission is missing

- **WHEN** a person is identified without approval for an endorsement
- **THEN** the rule excludes that endorsement

#### Scenario: Changelog input contains markup

- **WHEN** stored customer text contains HTML
- **THEN** the rendering example treats the input as text
