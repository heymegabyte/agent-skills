## Purpose

Route reusable software, site documents and machine setup to their maintained sources so generated products and restored hosts share tested implementations.

## ADDED Requirements

### Requirement: Keep product repositories thin

Product skills SHALL direct new sites to the theme.tools master site template and preserve existing products. They SHALL prefer options on existing components, then composed templates, then a new shared element. Reusable code belongs in theme.tools.

#### Scenario: Generate a multi-page SaaS

- **WHEN** a brief requests a new website from JSON
- **THEN** the guidance selects `templates/master-site-template`, compiles public routes to a validated json-render graph in `src/site.json` and keeps credentials and service bindings on the server
- **AND** the guidance requires verification of the running workflows in the consumer

#### Scenario: Extend a running site

- **WHEN** a consumer needs a reusable layout that the catalog cannot express through options
- **THEN** the guidance places the addition in theme.tools, checks its published interface and preserves existing consumer routes and content

### Requirement: Keep bootstrap and recovery records separate

Host guidance SHALL route shared setup and scripts to install.doctor. Machine-specific recovery records SHALL use a private repository named for the verified host.

#### Scenario: Review an hourly backup

- **WHEN** a host needs recoverable configuration
- **THEN** the guidance requires reviewed exports, a dedicated Healthchecks check, remote Git readback and restore evidence
- **AND** it keeps credentials and raw machine data outside Git and requires evidence before reporting coverage
