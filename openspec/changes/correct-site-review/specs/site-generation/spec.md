## Purpose

Generate accessible websites that protect visitor privacy. Verify public content, routes, assets and offline behavior through build evidence and rendered reviews.

## ADDED Requirements

### Requirement: Evidence for site review

Internal review SHALL use approved subscription tools and preserve measurements separately from opinions.

#### Scenario: Missing evidence

- **WHEN** the reviewer, screenshot or valid result is missing
- **THEN** record incomplete review and leave the gate open

#### Scenario: Shared media

- **WHEN** an image appears on another page
- **THEN** check the page context before assigning a score or alternative text
