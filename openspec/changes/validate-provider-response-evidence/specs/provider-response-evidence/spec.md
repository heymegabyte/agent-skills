## Purpose

Protect independent implementation review from ambiguous responses and accidental disclosure of provider content.

## ADDED Requirements

### Requirement: Verify provider evidence before accepting a result

The verifier SHALL require meaningful evidence and a unique, schema-conforming verdict. Parsing and validation failures SHALL omit response content.

#### Scenario: Invalid structured response

- **WHEN** a successful session returns malformed JSON or a value outside the requested object contract
- **THEN** the adapter rejects it without revealing the response

#### Scenario: Ambiguous verdict

- **WHEN** a reviewer returns duplicate keys, extra fields or contradictory blockers
- **THEN** verification rejects the verdict before producing a receipt

#### Scenario: Missing evidence

- **WHEN** the implementation evidence contains only whitespace
- **THEN** review stops before launching a provider
