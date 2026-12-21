## Purpose

Prevent Worker guidance from confusing disposable data with authoritative decisions across requests.

## ADDED Requirements

### Requirement: Select state guidance for explicit isolation questions

The offline router SHALL select the state rule for Worker state isolation and cross-request leakage.

#### Scenario: Focused and ordinary prompts

- **WHEN** the prompt asks about Worker state isolation or says only to let someone know
- **THEN** the former triggers the rule and the latter does not

### Requirement: Keep strict decisions independent of caches

The reference SHALL separate identities, fail closed on unavailable quota storage and apply a persistent fixed window.

#### Scenario: Window survives eviction

- **WHEN** storage reopens after 100 admissions before the deadline
- **THEN** the next attempt is denied and admission resumes at the exact deadline
