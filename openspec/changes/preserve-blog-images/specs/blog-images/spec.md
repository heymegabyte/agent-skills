## ADDED Requirements

### Requirement: Blog hero preservation

The importer SHALL verify every declared image before publication and only merge identical bytes.

#### Scenario: Invalid response

- **WHEN** an image fails to download or fails type or size checks
- **THEN** preparation fails without modifying the target directory

#### Scenario: Explicit cleanup

- **WHEN** the caller supplies old heroes after successful publication
- **THEN** remove only unreferenced importer assets with verified content hashes
