## Purpose

Keep on-demand technical references reachable from the catalog.

## ADDED Requirements

### Requirement: Local reference integrity

The checker SHALL report unresolved local Markdown references in rules, skill entry points and their Markdown resources.

#### Scenario: Canonical and portable sources

- **WHEN** an unnumbered skill, portable skill or submodule declares a missing target
- **THEN** each source is reported once per pointer and CI returns status 1

#### Scenario: Nonlocal references

- **WHEN** external URLs or example placeholders contain a reference-like path
- **THEN** they do not introduce a local target

#### Scenario: Unreadable catalog

- **WHEN** discovery encounters invalid roots, redirected documents or no sources
- **THEN** the command exits with status 2 and no partial report

#### Scenario: Advisory mode

- **WHEN** a pointer fails without CI enabled
- **THEN** a diagnostic is printed and the command exits successfully
