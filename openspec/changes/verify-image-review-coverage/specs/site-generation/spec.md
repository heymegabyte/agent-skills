## Purpose

Generate accessible websites that protect visitor privacy. Verify public content, routes, assets and offline behavior through build evidence and rendered reviews.

## ADDED Requirements

### Requirement: Complete review evidence

The validators SHALL require applicable current evidence for every image occurrence in static scope.

#### Scenario: Evidence gaps

- **WHEN** a page, asset or business context changes or the review is missing
- **THEN** return incomplete and identify the occurrence without uploading the asset

#### Scenario: Negative determination

- **WHEN** a reviewer rejects relevance, source or publication approval
- **THEN** return failure even if other assets pass

#### Scenario: Responsive images

- **WHEN** a page declares multiple candidates for a picture
- **THEN** inventory its candidates with the fallback image's alternative text
