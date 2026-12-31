## Purpose

Connect product requests to the applicable guidance while keeping the first prompt small.

## ADDED Requirements

### Requirement: Preserve policy and named intent

The router MUST respect named specialists, keep the ordinary preview within three entries and preserve full dependency selection under the configured budget.

#### Scenario: A CEO reviews a product

- **WHEN** a Paperclip CEO reviews product journeys and shared code on either model profile
- **THEN** the compact selection includes paperclip-operations and every suggestion resolves to a selected entry

#### Scenario: Website recovery on a small budget

- **WHEN** a site request includes checkout and social login
- **THEN** the complete plan retains all seven recovery entries, with the checkout policy visible when selected in the ordinary preview or deferred explicitly when the lean budget excludes it

#### Scenario: Explicit choices take precedence

- **WHEN** an operator names specialists before asking for checkout work
- **THEN** the callers see those selected specialists first in the specified order without duplicates or a budget increase
