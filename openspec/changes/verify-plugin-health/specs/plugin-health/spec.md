## Purpose

Diagnose the selected plugin installation through independent checks without triggering user hooks or refreshing the state under inspection.

## ADDED Requirements

### Requirement: Plugin health evidence

The plugin doctor SHALL report seven independently evaluated checks using evidence from the selected installation without running user hooks or refreshing state.

#### Scenario: Automation

- **WHEN** the doctor is run with JSON or quiet output
- **THEN** JSON is a single machine-readable report, quiet alone emits nothing and a failed check returns exit code 1

#### Scenario: False positive controls

- **WHEN** a shipped handler is absent, user settings disable hooks, a receipt is invalid, the index is stale or the link audit fails
- **THEN** the matching check fails even if unrelated files exist or were recently touched

#### Scenario: Plugin paths with spaces

- **WHEN** the plugin directory contains spaces
- **THEN** each shipped hook references a single script path and subprocess checks receive intact arguments

#### Scenario: Installed ownership

- **WHEN** SessionStart runs under node_modules in a project with a claimed change
- **THEN** the installed handler lists the change and owner without executing TypeScript through Node's automatic dependency stripping
