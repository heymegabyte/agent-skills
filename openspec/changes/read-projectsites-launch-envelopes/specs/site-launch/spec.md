## Purpose

Recover a site launch from the actual ProjectSites API responses.

## ADDED Requirements

### Requirement: Bind launch advice to the created site

The tool SHALL create once, recognize wrapped site and workflow records, and recommend deployment only on confirmed completion.

#### Scenario: Completed native workflow

- **WHEN** creation returns a site under data and the corresponding workflow reports completion
- **THEN** return that site identifier and the next deployment action

#### Scenario: Uncertain result

- **WHEN** creation is uncertain or workflow identity or state cannot be verified
- **THEN** direct the caller to list sites or read the known site status without another create request
