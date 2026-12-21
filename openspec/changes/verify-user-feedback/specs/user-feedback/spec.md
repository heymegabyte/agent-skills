## Purpose

Collect private ratings once, publish only moderated testimonials with current consent and report recommendation scores only from valid responses.

## ADDED Requirements

### Requirement: Collect feedback once and publish only approved quotes

The guide SHALL separate private ratings from testimonials, require explicit publication permission and moderation, and distinguish five-star feedback from recommendation surveys.

#### Scenario: Retry a private rating

- **WHEN** a customer retries the same submission after a lost response
- **THEN** the database contains one rating and the public query excludes its comment

#### Scenario: Withdraw an approved testimonial

- **WHEN** the contributor withdraws permission
- **THEN** the quote disappears from the public query

#### Scenario: Score an empty cohort

- **WHEN** no recommendation survey has a valid response
- **THEN** the score is unavailable
