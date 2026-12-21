## Purpose

Route company work to verified recipients, preserve independent approval gates and attribute scheduled outcomes to the execution that produced them.

## ADDED Requirements

### Requirement: Scope all routing and approval decisions

The Paperclip skill SHALL resolve company, project, agent and human recipient from current authorized evidence. It SHALL preserve independent review and repository protections.

#### Scenario: The roster has changed

- **WHEN** a cached role is missing, duplicated, paused or outside the authorized company
- **THEN** withhold that dispatch and reconcile membership without transferring it to a default recipient

#### Scenario: A release requires review

- **WHEN** a required pre-integration approval or check is missing
- **THEN** record the specific outstanding gate and preserve the integration hold

#### Scenario: A release has shipped

- **WHEN** a deployed change lacks independent production evidence
- **THEN** withhold completion until the exact revision and user outcome are verified

### Requirement: Distinguish existing activity from a new wake

The skill SHALL require a verified event, assignment, run and persisted effect to attribute a new scheduled outcome.

#### Scenario: A schedule coalesces

- **WHEN** an event reuses an existing execution
- **THEN** credit only the observations tied to the earlier run and do not duplicate the assignment

#### Scenario: Monitoring resumes after interruption

- **WHEN** the leader restarts or a duplicate starts
- **THEN** reconcile live work against the original deadline and fence the previous writer before recovery
