## Purpose

Report the actual response size and estimated token cost of gateway samples, disclosing pagination and unavailable comparisons.

## ADDED Requirements

### Requirement: Auditable sample accounting

The benchmark SHALL report UTF-8 byte counts and four-byte token estimates for the advertised definitions and each sampled first response.

#### Scenario: Multi-page skill

- **WHEN** the skill result exceeds one page
- **THEN** report the actual first page text including the continuation marker and indicate that another page exists

#### Scenario: No eligible comparison

- **WHEN** the primary search misses or the baseline is empty
- **THEN** disclose missing savings comparisons without positive savings claims or nonfinite percentages

#### Scenario: Report output

- **WHEN** a caller requests both a JSON stream and an output file
- **THEN** both contain identical complete JSON and argument or output failures exit nonzero
