# autonomous-work-admission Specification

## Purpose
Controls autonomous concurrency and recursive expansion so the fleet finishes the highest-value verified work within cost and reliability limits.

## Requirements

### Requirement: Work is admitted by evidence-backed priority
Admission SHALL consider priority, expected value, urgency, dependencies, risk, estimated cost, available capacity, deadline, and verification path.

#### Scenario: Low-value work competes with a committed outcome
- **WHEN** capacity cannot serve both items safely
- **THEN** the committed higher-value item is admitted first

### Requirement: WIP limits apply at every scope
The system SHALL enforce configurable company, project, agent, provider, and repository concurrency limits.

#### Scenario: Project WIP limit is reached
- **WHEN** another ready issue arrives
- **THEN** it remains queued without starting provider work or consuming a run reservation

### Requirement: Improvement loops stop on declining confidence
An additional improvement wave SHALL require minimum evidence, expected value, novelty, reversibility, budget health, and objective verifiability.

#### Scenario: Proposed ideas become repetitive or speculative
- **WHEN** the confidence or novelty score falls below policy
- **THEN** the loop stops with the last verified state preserved

### Requirement: Reliability pressure narrows expansion
Active incidents or fleet SLO error-budget burn SHALL reduce concurrency and disable nonessential scope expansion.

#### Scenario: Dead-letter SLO exceeds its budget
- **WHEN** measured dead-letter rate crosses the configured burn threshold
- **THEN** repair work is prioritized and optional expansion is paused automatically
