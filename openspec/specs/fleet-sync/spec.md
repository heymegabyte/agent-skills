# fleet-sync Specification

## Purpose

Help operators validate the packaged roster before they check live company access, workspaces and placement.

## Requirements

### Requirement: Operators can check the packaged fleet offline

The guide SHALL use the supported no-argument roster command and distinguish the result from live Paperclip identities, available computers and credential readiness.

#### Scenario: Check the roster without service credentials

- **WHEN** a maintainer runs the documented local verification with Node 24 and the package dependencies
- **THEN** the command reports offline status and packaged counts without a service call
- **AND** the guide directs the maintainer to the separate company, repository and placement checks before assignment
