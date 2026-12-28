## ADDED Requirements

### Requirement: Coalesced records

Paperclip usage readers SHALL process distinct records within one event and preserve missing usage separately from zero.

#### Scenario: A payload contains duplicate records and one distinct usage report

- **WHEN** a payload contains duplicate records and one distinct usage report
- **THEN** count the report once and leave absent fields unknown
