## Purpose

Select relevant skills and their dependencies within budget using the request, project and session. Preserve permissions and evidence when handing off work.

## ADDED Requirements

### Requirement: Company operations discovery

Clients SHALL discover the company procedure alongside any server-owned paperclip entry.

#### Scenario: CEO campaign

- **WHEN** the operator requests a Paperclip CEO campaign
- **THEN** the explicit operations route selects paperclip-operations and leaves formal stage verdicts to the stage skill

#### Scenario: Existing vendor entry

- **WHEN** links refresh twice in a home with a vendor paperclip skill
- **THEN** the vendor entry remains unchanged and the second refresh adds no links
