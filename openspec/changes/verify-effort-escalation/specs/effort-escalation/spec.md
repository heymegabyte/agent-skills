## Purpose

Match task effort to the strongest relevant signal without letting cosmetic wording obscure demanding work.

## ADDED Requirements

### Requirement: Strongest effort signal wins

The offline classifier SHALL preserve the strongest matching tier, return the original evidence fields and reserve length-based promotion for neutral tasks.

#### Scenario: Mixed evidence

- **WHEN** a maximum-tier phrase appears alongside any number of cosmetic phrases
- **THEN** the result is max even when the additive score is low

#### Scenario: Routine implementation

- **WHEN** several implementation phrases occur without a maximum-tier signal
- **THEN** the level remains high, including when a cosmetic edit is also requested

#### Scenario: Hook input

- **WHEN** a hook payload supplies a task, raw text or unrelated metadata
- **THEN** classify the task or raw text and use the neutral fallback for metadata alone without initiating external calls
