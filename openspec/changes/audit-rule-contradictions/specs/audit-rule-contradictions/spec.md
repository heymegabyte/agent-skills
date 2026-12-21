## Purpose

Distinguish corroborated tool exclusions from opposing requirements in cross-file rule reviews.

## ADDED Requirements

### Requirement: Corroborated authorship scope

The auditor SHALL distinguish an explicit author assignment accompanied by a matching prohibition on another tool from a requirement to use the prohibited tool.

#### Scenario: Complementary language

- **WHEN** the same action, subject and excluded tool recur beside a requirement for a different named author
- **THEN** the repeated exclusion does not create a conflict through shared artifacts alone

#### Scenario: Overlap or insufficient evidence

- **WHEN** the author list includes the prohibited identifier or its stated alias, or corroborating evidence is absent
- **THEN** the regular comparison and confidence rules still apply

#### Scenario: Multiple policies per line

- **WHEN** another clause on the same line genuinely opposes the prohibition
- **THEN** the genuine conflict remains in the report with its physical locations
