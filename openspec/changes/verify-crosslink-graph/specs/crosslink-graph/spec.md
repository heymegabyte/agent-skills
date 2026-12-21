## Purpose

Show how rules connect to the broader catalog while preserving isolated entries and distributing rank from nodes without outgoing links.

## ADDED Requirements

### Requirement: Consistent rule graph

The graph SHALL derive edges from the shared discovery and extraction contract, redistribute dangling rank uniformly and preserve the advisory report format.

#### Scenario: Mixed targets

- **WHEN** a rule links to a nested rule and to a non-rule catalog entry
- **THEN** both targets receive edges and only rules appear in the hub list

#### Scenario: Sink and isolated rules

- **WHEN** a node has no outgoing links
- **THEN** its score contributes uniformly to all nodes each iteration and disconnected rules remain visible

#### Scenario: Heavy output

- **WHEN** the graph is piped to another process
- **THEN** the entire JSON document is readable and isolated rules do not fail CI
