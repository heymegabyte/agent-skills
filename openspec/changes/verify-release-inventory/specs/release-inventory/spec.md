## Purpose

Keep active R2 releases safe by reviewing only retired assets whose complete listing matches the recorded inventory.

## ADDED Requirements

### Requirement: Protect active releases during R2 cleanup

The review example SHALL restrict proposals to a retired release, require complete pagination and compare each object with the recorded inventory without deleting anything.

#### Scenario: Incomplete release evidence

- **WHEN** one expected asset is absent
- **THEN** the entire proposal fails
