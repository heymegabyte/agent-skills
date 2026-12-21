## ADDED Requirements

### Requirement: Coherent native evidence

A verified canary SHALL observe the graph symbol, Context Mode, a filtered preview, exact full recall and the hidden marker in one trace for the reported run.

#### Scenario: Partial observations

- **WHEN** calls span different runs or traces, use a different recall hash or report failed results
- **THEN** verification fails

#### Scenario: Incomplete report

- **WHEN** the coordinator lacks a complete four-check report
- **THEN** it cannot issue a verified receipt

### Requirement: Preserve unresolved graph state

Cleanup SHALL preserve a graph when the worker outcome is indeterminate.

#### Scenario: Lost worker result

- **WHEN** the gateway stops without proof of a terminal worker outcome
- **THEN** cleanup does not request index deletion
