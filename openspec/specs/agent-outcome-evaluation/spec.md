# agent-outcome-evaluation Specification

## Purpose

Turns production and controlled-test outcomes into reproducible decisions about agent, skill, model, provider, and policy versions.

## Requirements

### Requirement: Evaluations use versioned outcome records

Each evaluated execution SHALL identify agent, skill, prompt policy, model, provider, environment, task class, and evaluator versions.

#### Scenario: Skill revision changes results

- **WHEN** outcomes are compared across skill versions
- **THEN** the comparison controls for task class and reports version-specific evidence rather than aggregating incompatible runs

### Requirement: Scorecards cover quality and operational cost

Scorecards SHALL include accepted-output rate, escaped defects, rollback frequency, human rework, cycle time, priced cost, safety findings, and recovery success where applicable.

#### Scenario: Faster agent causes more rollbacks

- **WHEN** an agent improves cycle time but degrades rollback or defect metrics
- **THEN** the scorecard exposes the trade-off and does not classify speed alone as improvement

### Requirement: Promotion decisions require reproducible evidence

Agent, skill, model, and policy promotion SHALL require minimum sample criteria, regression thresholds, and links to raw sanitized evidence.

#### Scenario: Candidate has insufficient sample size

- **WHEN** a candidate appears better but has not met its declared evidence threshold
- **THEN** it remains experimental and cannot replace the current default

### Requirement: Evaluation creates governed corrective work

Material regressions and recovery-exercise failures SHALL create deduplicated, prioritized work in the authoritative ledger.

#### Scenario: A game day misses its recovery objective

- **WHEN** measured recovery exceeds its target
- **THEN** one linked corrective issue is created with evidence, owner, severity, and acceptance criteria
