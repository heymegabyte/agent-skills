## Purpose

Make the most specific applicable guidance visible within existing router limits.

## ADDED Requirements

### Requirement: Rank direct guidance within the budget

The router SHALL preserve mandatory and reserved selections and prioritize explicit names followed by the strongest declared phrase match.

#### Scenario: Site generation

- **WHEN** a site generation request competes with generic site guidance at the lean budget
- **THEN** the site generation skill and seven recovery entries reach the shortlist within budget

#### Scenario: Mandatory rules

- **WHEN** a request matches a mandatory rule
- **THEN** its trigger contributes to shortlist ordering without weakening its mandatory reason

#### Scenario: Tied phrases

- **WHEN** two declarations have equal specificity and neither matches the skill name
- **THEN** priority, size and stable ID break ties independently of index insertion order

### Requirement: Expose deferred guidance

The router SHALL distinguish named or multiword guidance deferred for budget from selected content. The hook SHALL show up to three such identifiers separately.

#### Scenario: Secondary reference is too large

- **WHEN** the lean site generation route cannot fit the Cloudflare integration reference
- **THEN** the hook identifies it for on-demand reading without counting it as selected
