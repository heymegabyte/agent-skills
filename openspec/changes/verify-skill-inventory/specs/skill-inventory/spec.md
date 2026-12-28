## Purpose

Identify canonical skills across linked and generated installations, flag invalid profiles and preserve usable entries during diagnosis.

## ADDED Requirements

### Requirement: Consistent local skill inventory

The doctor SHALL count one canonical description per name and report malformed inputs without losing valid siblings.

#### Scenario: Mirrored catalog

- **WHEN** a skill has generated and linked copies
- **THEN** keep the source path and list redundant paths separately

#### Scenario: Invalid profile

- **WHEN** a Claude registry contains an ambiguous or escaping destination
- **THEN** flag the registry and reject synchronization before writing links

#### Scenario: Arbitrary body bytes

- **WHEN** valid metadata precedes a non-UTF-8 skill body
- **THEN** inventory the header without decoding the body
