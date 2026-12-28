## Purpose

Prevent historical snippets from silently presenting obsolete operating instructions.

## ADDED Requirements

### Requirement: Keep historical context attached to results

The fleet reader SHALL distinguish known historical sources at query time without modifying the index or the source documents.

#### Scenario: Many old results compete with one current file

- **WHEN** more than twenty historical sources and one other document match a query
- **THEN** include the other document first and label every historical excerpt within the twenty-result limit

#### Scenario: Inspect prior evidence

- **WHEN** a caller requests history only
- **THEN** return matching historical excerpts in ranked order with their paths and no unrelated project documents

#### Scenario: An unrelated file shares a name

- **WHEN** a project document shares a root ledger name
- **THEN** leave its excerpt unmodified
