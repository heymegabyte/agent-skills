## ADDED Requirements

### Requirement: Provider usage provenance

Claude usage summaries SHALL associate observed usage with the provider and run that reported it.

#### Scenario: Two runs report usage but only one confirms retained filtered output

- **WHEN** two runs report usage but only one confirms retained filtered output
- **THEN** attribute persistence only to the run with that evidence
