## Purpose

Keep row selection scoped to the visible page and preserve stable ordering and tenant boundaries as users move through filtered results.

## ADDED Requirements

### Requirement: Scope page selection

The guide SHALL derive checked, mixed and disabled states from the current page and preserve other pages on a page toggle.

#### Scenario: The user clears a partial selection

- **WHEN** the user clears the current page with selected rows elsewhere
- **THEN** only current page IDs are removed and the previous state remains unchanged

#### Scenario: No rows match

- **WHEN** a page is empty
- **THEN** its checkbox is disabled and unchecked

### Requirement: Preserve ordered results

The guide SHALL use the same tenant and filter constraints on every sequential page and compare both sort keys.

#### Scenario: Equal timestamps span pages

- **WHEN** a page ends halfway through rows with equal timestamps
- **THEN** the next page continues in ID order without duplicates or unrelated rows
