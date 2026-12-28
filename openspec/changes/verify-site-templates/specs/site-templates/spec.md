## Purpose

Help site authors offer fair feedback choices, verified donation flows and readable localized content without inventing campaign or contact details.

## ADDED Requirements

### Requirement: Accurate generation instructions

The template guide and its prompts SHALL offer all eligible customers the same review choices, use a verified hosted donation flow and avoid fabricated campaign data.

#### Scenario: Feedback from a dissatisfied visitor

- **WHEN** a customer chooses to share feedback
- **THEN** both review and private feedback paths remain available without a rating filter

#### Scenario: Unknown campaign total

- **WHEN** the reporting source is missing
- **THEN** omit the progress widget and require confirmation of the supported donation cadence

### Requirement: Reusable template examples

The guide SHALL preserve international contact numbers, link equivalent translated routes, and leave content readable when animation setup fails.

#### Scenario: A translated route has a different slug

- **WHEN** the user changes language
- **THEN** resolve the published translation by route identity and omit unavailable translations

#### Scenario: A phone lacks a country code

- **WHEN** a local phone number has no verified international destination
- **THEN** present plain text without guessing a country code
