## Purpose

Select website rebuild guidance when a request concerns a site.

## ADDED Requirements

### Requirement: Scope website triggers

The router SHALL avoid direct website matches from generic maintenance verbs alone while preserving the recovery set on website builds.

#### Scenario: Database maintenance

- **WHEN** a user asks to rebuild a database index
- **THEN** no website rebuild guide receives a direct match and the website workflow stays inactive

#### Scenario: Domain rebuild

- **WHEN** a rebuild names a domain
- **THEN** all seven reserved entries remain in the shortlist at both tested budgets
