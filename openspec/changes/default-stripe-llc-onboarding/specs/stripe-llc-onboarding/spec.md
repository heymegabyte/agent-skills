## Purpose

Keep each LLC’s Stripe account separate, reconcile uncertain submissions and use the owner’s country preference only when the evidence permits.

## ADDED Requirements

### Requirement: Default new account country and separate LLC onboarding

The shared skill and payment rule SHALL use the owner's United States default when opening a new Stripe account and keep distinct LLC accounts independent.

#### Scenario: No override or conflict

- **WHEN** onboarding is authorized for a confirmed LLC with no matching or pending account
- **THEN** select United States without another question, use the confirmed name and domain, choose a separate account without data sharing and verify the result

#### Scenario: Country evidence differs

- **WHEN** the user specifies another country or existing evidence conflicts
- **THEN** follow an unambiguous override and resolve any contradiction before submission without changing existing accounts

#### Scenario: Uncertain create outcome

- **WHEN** an account might already exist or a create times out
- **THEN** reconcile account identity and pending operations before retrying, with no duplicate submission

#### Scenario: Additional declarations or charges

- **WHEN** onboarding requests unsupported declarations, money movement or paid Atlas formation
- **THEN** stop at that step without guessing, attesting, paying or purchasing formation
