## ADDED Requirements

### Requirement: Controlled consumer evidence

The controlled verifier SHALL require the expected consumer identity, verification command and reviewed program before closing the release receipt.

#### Scenario: Success text without consumption

- **WHEN** the probe is replaced by a script printing the expected success object
- **THEN** the receipt blocks at consumer behavior without executing the replacement

#### Scenario: Consistent but unrelated consumer

- **WHEN** both package and lock metadata name another consumer
- **THEN** the receipt blocks at the consumer manifest

#### Scenario: Incomplete registry evidence

- **WHEN** a registry response is partial, oversized or contains invalid metadata bytes
- **THEN** the verifier refuses to close the receipt
