## Purpose

Ensure only confirmed warm requests suppress future attempts on the same endpoint, model and prefix.

## ADDED Requirements

### Requirement: Verify warm replies

The routing command SHALL validate the response and persist the timestamp before reporting a successful warm request.

#### Scenario: Invalid response

- **WHEN** HTTP 200 carries a malformed completion
- **THEN** explicit warming fails without a fresh stamp and a lazy run still invokes OpenCode

#### Scenario: Successful probe

- **WHEN** usage is consistent and a completed response reaches the token limit
- **THEN** the stamp is fresh even with zero cache hits
