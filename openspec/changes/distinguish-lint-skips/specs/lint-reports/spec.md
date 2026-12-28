## Purpose

Tell maintainers which checks ran, failed or were skipped. Preserve blocking failures and flag contradictory results in both human and machine reports.

## ADDED Requirements

### Requirement: Report actual lint execution

The runner SHALL distinguish skipped checks from successful validation and shall not present conflicting evidence as clean.

#### Scenario: Optional verifier absent

- **WHEN** the optional fixture tool is unavailable
- **THEN** the report counts one advisory skip without changing the hard exit

#### Scenario: Verification fails

- **WHEN** an available verifier fails or emits contradictory evidence
- **THEN** the runner reports a nonclean result and withholds the clean summary
