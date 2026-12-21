## Purpose

Protect clients of the hardened Bitwarden, GitHub, OpenAI, Resend, Square, Stripe and Twilio tool servers from upstream diagnostics and unbounded response reads.

## ADDED Requirements

### Requirement: Bounded JSON requests and responses

Each covered handler SHALL validate arguments within 65,536 serialized UTF-8 bytes and use a 30-second fetch signal through response consumption. It SHALL stop reading above 1,048,576 bytes and return fixed tool errors for malformed data, failed requests and non-success HTTP statuses.

#### Scenario: A provider includes private details in a failed response

- **WHEN** the provider returns HTTP 429 with a diagnostic body
- **THEN** the tool returns isError with HTTP_ERROR and status 429 without reflecting the body

#### Scenario: Invalid arguments

- **WHEN** a caller submits invalid or oversized arguments
- **THEN** validation returns a fixed error before issuing a request

#### Scenario: A valid response arrives

- **WHEN** the request succeeds with JSON or status 204 or 205
- **THEN** the tool returns the decoded JSON or an empty object for the two no-content statuses
