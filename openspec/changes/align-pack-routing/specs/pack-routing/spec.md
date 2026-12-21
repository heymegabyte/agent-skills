## Purpose

Apply the same pack declaration rules during routing and release validation while keeping command helpers out of prompts.

## ADDED Requirements

### Requirement: Read consistent pack declarations

The router and release validator SHALL use the same declaration rules. Only local regular pack files with canonical names may supply members.

#### Scenario: Valid declarations

- **WHEN** a pack declares rules, helpers and categories
- **THEN** routing preserves declaration order and skips helpers while release checks include them

#### Scenario: Invalid declarations

- **WHEN** a present pack has a mismatched slug, duplicate member, duplicate key or noncanonical list
- **THEN** both consumers reject it before returning any members

#### Scenario: Optional and linked sources

- **WHEN** a requested pack is absent
- **THEN** local selection returns no members
- **AND** linked pack files and linked pack directories raise an error
