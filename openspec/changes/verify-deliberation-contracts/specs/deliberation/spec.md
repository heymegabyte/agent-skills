## Purpose

Tie research to its original request and preserve distinct unresolved reviewer positions across deliberation rounds.

## ADDED Requirements

### Requirement: Stable research evidence

The deliberation module SHALL bind research receipts to the original request and reject missing or altered evidence.

#### Scenario: Altered receipt

- **WHEN** a receipt changes after collection
- **THEN** its digest cannot satisfy the research domain

### Requirement: Valid conference decisions

Conference review SHALL require available families, well-formed responses and complete exchanges. Each unresolved position SHALL persist independently across rounds.

#### Scenario: Unavailable reviewer

- **WHEN** a risk review cites an absent family
- **THEN** the review remains blocked

#### Scenario: Distinct positions

- **WHEN** two dissent pairs would collide when joined with a colon
- **THEN** resolving one leaves the other outstanding
