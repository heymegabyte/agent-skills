## Purpose

Make recurring donation totals and consent explicit, validate checkout on the server and acknowledge each confirmed payment only once.

## ADDED Requirements

### Requirement: Consistent donation checkout

The donation guides SHALL use one server-owned Stripe Checkout contract, require evidence for donor-facing claims and distinguish a paid gift from a browser redirect.

#### Scenario: A donor selects monthly giving

- **WHEN** the donor reviews a recurring gift and any extra contribution
- **THEN** the complete recurring total is visible and billing requires explicit consent

#### Scenario: An unsupported amount or account reaches checkout

- **WHEN** the requested currency, amount, campaign or account is unavailable
- **THEN** the server refuses checkout before creating a session

#### Scenario: Stripe delivers related or repeated notifications

- **WHEN** an initial subscription payment triggers both Checkout and invoice events
- **THEN** the policy records one confirmed gift and one acknowledgement for that invoice
