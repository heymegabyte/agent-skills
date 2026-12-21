## Purpose

Support Twilio Messaging API key pairs without misrepresenting an API key as an OAuth bearer token.

## ADDED Requirements

### Requirement: Select credentials without accidental fallback

The Messaging adapters SHALL encode a complete key SID and secret using HTTP Basic. When either field is supplied but the pair is invalid, they SHALL fail before fetch. OAuth access tokens SHALL remain usable without a pair.

#### Scenario: Two credential sources are present

- **WHEN** a caller supplies a complete key pair and a bearer token
- **THEN** the outgoing request uses only the pair

#### Scenario: Key rotation is incomplete

- **WHEN** a key SID is set without a secret
- **THEN** no request is sent even if an OAuth token is available

#### Scenario: An unrelated provider is forged

- **WHEN** a different origin includes Twilio in a path or hostname suffix
- **THEN** the generated handler has no access to the Twilio key bindings
