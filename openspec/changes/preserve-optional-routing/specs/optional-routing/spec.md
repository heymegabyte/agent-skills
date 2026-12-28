## Purpose

Restore missing path constraints only when the source supplies them and preserve explicit local scope choices.

## ADDED Requirements

### Requirement: Preserve native path scope

The catalog audit SHALL distinguish a missing optional scope from a populated source constraint.

#### Scenario: Absent or empty fallback

- **WHEN** an otherwise complete rule or skill omits paths and has no nonempty source constraint
- **THEN** check succeeds and apply preserves the file byte for byte

#### Scenario: Existing custom scope

- **WHEN** a local document explicitly supplies an empty list or custom patterns
- **THEN** application preserves that value even if a matching source has a nonempty list

#### Scenario: Missing local constraint

- **WHEN** a local document lacks paths and the source supplies a nonempty list
- **THEN** application copies only that missing constraint while retaining local fields
