## Purpose

Verify every planned and retained route across locales using reviewed translation mappings, page inventories and redirect evidence.

## ADDED Requirements

### Requirement: Route identity and locale completeness

The validator SHALL enforce the organization minimum independently for English, require retained and supplied planned routes, and require every English route in each selected translation.

#### Scenario: Equal counts conceal a gap

- **WHEN** a locale replaces a translated route with a different page
- **THEN** the report names the missing path and the command exits 1

#### Scenario: Duplicate source URLs

- **WHEN** a crawler supplies repeated references to the same retained pathname
- **THEN** the validator counts the retained route once

#### Scenario: Planned pages

- **WHEN** the research pipeline supplies canonical floor routes or jewel briefs
- **THEN** the validator requires their concrete paths even if the numeric minimum is met

### Requirement: Trustworthy route evidence

The validator SHALL count only page locations and regular HTML files, distinguish missing evidence from successful checks and reject malformed configuration with exit 2.

#### Scenario: Extension URLs

- **WHEN** sitemap XML includes media locations, comments or alternate links
- **THEN** the validator counts only direct URL entries in the sitemap namespace

#### Scenario: Unavailable redirect evidence

- **WHEN** a retired URL check fails to obtain a response
- **THEN** the report names the failure and the gate exits 1

### Requirement: Locale selection and route mapping

The validator SHALL reserve unprefixed English paths, apply full-route research strategies and honor explicit equivalents in the locale plan.

#### Scenario: Alternate slug

- **WHEN** a reviewed translation pairs `/contact` and `/es/contacto`
- **THEN** the validator requires the mapped Spanish path and maps it back to the English identity

#### Scenario: English default

- **WHEN** an empty locale list and English-prefixed pages are supplied
- **THEN** only the unprefixed English inventory counts and the gate reports the unexpected prefix
