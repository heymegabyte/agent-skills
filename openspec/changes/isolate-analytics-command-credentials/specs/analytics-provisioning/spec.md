## Purpose

Bind analytics provisioning to the intended project and publish local identifiers only after every configured provider confirms the selection.

## ADDED Requirements

### Requirement: Scope administrative tokens to analytics requests

The launcher SHALL omit POSTHOG_PERSONAL_API_KEY and SENTRY_AUTH_TOKEN from external helper environments.

#### Scenario: Direct analytics credentials

- **WHEN** a project uses both tokens and requests a Worker update
- **THEN** the Google probe and Worker command receive neither token and the Worker still receives its public DSN

#### Scenario: One credential needs lookup

- **WHEN** the launcher uses the broker for one provider
- **THEN** the broker receives the requested name without inheriting the other provider's token
