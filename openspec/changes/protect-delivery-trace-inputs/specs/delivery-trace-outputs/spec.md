## Purpose

Preserve delivery evidence and avoid unintended disclosures while generating reports and change artifacts.

## ADDED Requirements

### Requirement: Delivery commands preserve input files

The delivery CLI SHALL validate options before dispatch and reject outputs that alias input files.

#### Scenario: A report points to its own ledger

- **WHEN** the output points to the ledger directly, through a link or through an alternate name
- **THEN** fail without modifying the input or printing records

#### Scenario: A compiled ledger conflicts with the supplied scope

- **WHEN** an output bundle would replace the source scope with its final ledger
- **THEN** reject the bundle before replacing any artifacts

#### Scenario: Standalone import or malformed filters

- **WHEN** a utility is imported or a query has ambiguous arguments
- **THEN** refrain from producing a report

#### Scenario: Fresh or existing report

- **WHEN** the output names an independent regular file
- **THEN** atomically publish the complete report and preserve the input
