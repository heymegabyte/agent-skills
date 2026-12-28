## Purpose

Keep OpenCode gateway selection and provider relay outcomes observable without disclosing provider details.

## ADDED Requirements

### Requirement: Distinguish upstream setup outcomes

The relay SHALL report a failed connection once and preserve successful CONNECT forwarding.

#### Scenario: Upstream error or timeout

- **WHEN** an authorized tunnel fails before establishment
- **THEN** a connection error returns 502 and a timeout returns 504, with one failure counted

#### Scenario: Successful tunnel

- **WHEN** the authorized upstream connects
- **THEN** the client receives 200 before tunneled data and the relay records a connection
