## Purpose

Preserve Paperclip run attribution and keep private metadata out of diagnostics for LiteLLM requests.

## ADDED Requirements

### Requirement: Validate metadata before updating headers

The plugin SHALL reject malformed or ambiguous spend metadata without exposing its contents or changing outgoing headers.

#### Scenario: Duplicate decoded names

- **WHEN** any metadata layer contains duplicate JSON names including escaped equivalents
- **THEN** the hook fails before merging and leaves existing headers intact

#### Scenario: Invalid input

- **WHEN** metadata contains malformed JSON, unsafe integer values or nonfinite numbers
- **THEN** the hook returns a generic error with no payload or parser cause

#### Scenario: Unicode attribution

- **WHEN** a provider or hook supplies multilingual labels and an obsolete run identifier
- **THEN** the outgoing Fetch header preserves those labels and carries the native Paperclip run identifier
