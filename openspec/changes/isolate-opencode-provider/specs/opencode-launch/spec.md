## Purpose

Limit OpenCode credentials to the chosen provider while preserving native authentication, graph plugins and caller settings.

## ADDED Requirements

### Requirement: Scope credentials to the selected route

The launcher SHALL clear inherited premium overrides and give only the selected route its environment credential at execution time.

#### Scenario: Native direct provider

- **WHEN** the private native auth store contains a usable direct entry
- **THEN** launch without injecting a provider key or invoking the broker

#### Scenario: Failed secret lookup

- **WHEN** a broker prints a value but exits unsuccessfully
- **THEN** suppress that output and fail before inference

#### Scenario: Ambiguous selection

- **WHEN** the model is invalid, repeated or cannot be resolved
- **THEN** reject the launch without selecting an unrelated provider

#### Scenario: Configuration composition

- **WHEN** local adapters add a plugin to an existing graph
- **THEN** retain the graph plugins and caller settings
