## Purpose

Select relevant skills and their dependencies within budget using the request, project and session. Preserve permissions and evidence when handing off work.

## ADDED Requirements

### Requirement: Route continuous project delivery

The operations skill SHALL distinguish project goals, work ownership and verified delivery while retaining all assignment, budget, review and release gates.

#### Scenario: Existing work

- **WHEN** a scheduled event reuses a queued project issue
- **THEN** preserve the current owner and inspect the original execution before dispatch or credit

#### Scenario: Verified milestone

- **WHEN** a milestone has independent release evidence
- **THEN** retain the authorized project goal and identify its next valuable outcome or dated review

#### Scenario: UI delivery

- **WHEN** the CEO delegates an authorized UI milestone
- **THEN** provide a reproducible journey, shared component ownership, review targets and a production check in the first handoff

#### Scenario: Unrelated UI request

- **WHEN** a user requests a generic UI change without Paperclip operations
- **THEN** no explicit operations trigger fires
