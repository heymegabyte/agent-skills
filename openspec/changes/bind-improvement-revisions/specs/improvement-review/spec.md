## Purpose

Count improvement reviews only against verified integration history and require two stable reviews of the same revision before closure.

## ADDED Requirements

### Requirement: Verify every review base

The pipeline SHALL require the original checkout and authority, current HEAD and actual integrated commit ancestry before recording any review.

#### Scenario: No work proposed

- **WHEN** a review returns zero candidates against stale or unrelated history
- **THEN** the pipeline rejects it before counting the round

#### Scenario: Local history substitutions

- **WHEN** an annotated tag or replacement object would make an integration appear eligible
- **THEN** only the underlying committed history counts

### Requirement: Converge on one revision

The pipeline SHALL require two consecutive no-winner reviews of the same revision with stable evidence and coverage.

#### Scenario: New commit between reviews

- **WHEN** the checkout advances and evidence labels remain stable
- **THEN** the new revision requires two fresh reviews and replay preserves that decision

#### Scenario: Offline legacy record

- **WHEN** a historical state has no revision fields
- **THEN** its existing receipt digests remain verifiable
