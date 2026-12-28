## ADDED Requirements

### Requirement: Megabyte route behavior

Megabyte edge checks SHALL validate the status and content type of each required route.

#### Scenario: The apex renders but health or an image URL returns an unexpected response

- **WHEN** the apex renders but health or an image URL returns an unexpected response
- **THEN** identify the failing route and withhold the live verification result
