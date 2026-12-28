## Purpose

Keep pruning policy metadata consistent with the MCP tools available in checked-in servers.

## ADDED Requirements

### Requirement: Unambiguous pruning policies

The validator SHALL reject ambiguous rules, contradictory counts and inconsistent category membership.

#### Scenario: Conflicting names or counts

- **WHEN** a policy supplies multiple selectors, duplicate keys or a stale current count
- **THEN** inspection fails before the registry can report a policy match

#### Scenario: Category drift

- **WHEN** an optional category map omits, repeats or invents an allowed tool
- **THEN** inspection reports a policy violation

#### Scenario: Square category coverage

- **WHEN** the standard and hardened Square inventories are tested
- **THEN** all 50 tools in each must belong to exactly one expected route group

#### Scenario: Optional policy

- **WHEN** no local policy exists
- **THEN** tool validation still checks the source without claiming a policy match
