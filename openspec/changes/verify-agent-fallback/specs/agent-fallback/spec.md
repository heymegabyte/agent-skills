## Purpose

Identify Opus profiles whose effort or fallback settings would leave an agent without a usable alternative.

## ADDED Requirements

### Requirement: Complete fallback checks

The checker SHALL validate Opus profiles and their sibling aliases using actual YAML data, preserving human and machine output contracts.

#### Scenario: A quoted or pinned profile lacks a fallback

- **WHEN** a profile identifies Opus but lacks usable effort or fallback data
- **THEN** name the affected profile and fields and return failure

#### Scenario: Optional alternate field names

- **WHEN** a profile uses supported alternate names with valid values
- **THEN** accept those names and fail if both forms disagree

#### Scenario: Unreadable or invalid input

- **WHEN** the inventory is missing or a profile cannot be parsed
- **THEN** report the problem and fail the audit
