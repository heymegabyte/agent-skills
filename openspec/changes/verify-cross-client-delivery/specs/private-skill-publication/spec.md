## Purpose

Keep the private skills catalog in sync with reviewed changes on main while protecting publisher credentials and preserving the last verified version of each skill.

## ADDED Requirements

### Requirement: Classify every skill before distribution
The publisher SHALL use the client manifest and explicitly reviewed private variants to account for every canonical skill root. Independent archives SHALL resolve linked local documents without another installed skill. Cloud marketplace artifacts SHALL exclude executable helpers and host settings.

#### Scenario: The publisher encounters a previously unknown root
- **WHEN** a new skill folder is outside the client manifest and the reviewed exception list
- **THEN** packaging stops before any private upload

#### Scenario: A guide depends on a shared rule
- **WHEN** an independent consumer unpacks a single guide outside the original checkout
- **THEN** the rewritten reference resolves inside that package and the original repository path is unnecessary

### Requirement: Distinguish revision approval from private delivery
The private publisher SHALL compare the reviewed build digest with its installed code and current catalog before upload. Publication SHALL preserve the previous version and report incomplete remote evidence separately from successful checks.

#### Scenario: A title matches but a reference has changed
- **WHEN** an independently exported archive contains a changed reference under the expected title
- **THEN** the delivery verifier rejects the release even if its revision receipt matches

### Requirement: Qualify the actual client and execution host
Verification SHALL record the observed client, route, identity scope and outcome separately. A controller SHALL retain a single owner for each external effect and treat unresolved worker starts as pending until reconciled.

#### Scenario: A different connector succeeds
- **WHEN** a native connector reads a fixture and the primary portal still needs authentication
- **THEN** only the observed native result can pass

#### Scenario: A dispatch loses its response
- **WHEN** a worker may have started but its receipt is missing
- **THEN** the coordinator reconciles that dispatch before allowing another writer

### Requirement: Preserve portal permissions across a staged rollout
A portal planner SHALL reject stale mapping snapshots, preserve unrelated entries and maintain existing effective capability selections when requiring review for future additions.

#### Scenario: An upstream adds a tool
- **WHEN** a new capability appears after the mapping was converted to explicit selections
- **THEN** the new capability remains unavailable pending review and the preceding allowed operations stay eligible
