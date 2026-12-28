## Purpose

Match explicit operations requests to their owning rules while preserving default priority, optional path scope and inactive history records.

## ADDED Requirements

### Requirement: Preserve operational scope

The operations catalog SHALL mirror declared pack membership without adding file scopes or changing the effective default priority.

#### Scenario: Indexing an operations document

- **WHEN** the router indexes any of the ten reviewed documents
- **THEN** its declared pack matches the sole owning manifest, priority is three and path scope stays absent

### Requirement: Route specific operational prompts

The phrase matcher SHALL recognize explicit operational requests without activating the history document.

#### Scenario: A specific policy request

- **WHEN** a prompt asks about Infisical profile topology
- **THEN** the topology rule matches by phrase and the history document does not

#### Scenario: Unrelated terms

- **WHEN** a prompt asks for ledger colors or a customer profile
- **THEN** the new operations triggers do not match
