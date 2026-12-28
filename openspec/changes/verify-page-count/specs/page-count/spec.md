## Purpose

Measure actual published routes against retained pages and organization requirements so matching totals cannot hide missing content.

## ADDED Requirements

### Requirement: Verified static route inventory

The offline counter SHALL measure distinct built routes, require retained source paths, validate any supplied sitemap and apply the existing organization gate to classified inventories.

#### Scenario: A missing page is masked by a different file

- **WHEN** retained source and built counts agree but a retained path is missing
- **THEN** the command fails and identifies the missing path

#### Scenario: Organization-specific coverage

- **WHEN** a classified build provides enough declarations but too few actual pages or translations
- **THEN** the command fails and indicates which static or inventory check failed

#### Scenario: Optional dates

- **WHEN** a matching sitemap supplies a location without an update date
- **THEN** its missing date alone does not block the build
- **AND** a malformed supplied date is rejected
