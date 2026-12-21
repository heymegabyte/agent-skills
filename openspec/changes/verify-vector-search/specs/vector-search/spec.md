## Purpose

Match vector scores to current passages in rank order and withhold answers that rely on unavailable sources.

## ADDED Requirements

### Requirement: Reconcile ranked passages

The guide SHALL make replay safe for immutable chunks, pair each score with the matching live passage and exclude retired text from new searches.

#### Scenario: A vector remains visible after deletion

- **WHEN** the index returns a retired chunk alongside live results in a different order from D1
- **THEN** only live matches appear in rank order with the correct scores.

#### Scenario: A source is absent

- **WHEN** a model returns an unknown document reference
- **THEN** the consumer withholds the unverified answer.
