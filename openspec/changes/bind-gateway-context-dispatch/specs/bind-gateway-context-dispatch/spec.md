## Purpose

Limit graph access to authenticated dispatches with a current lease and checkpoint, and record the worktree and task behind each call.

## ADDED Requirements

### Requirement: Authenticated task context binding

The gateway SHALL bind a graph request to an authenticated coordinator dispatch, its leased worktree, and a current durable checkpoint.

#### Scenario: A gateway worker uses the authorized graph

- **WHEN** the coordinator dispatches a context-bearing task to a supported route
- **THEN** a fresh tool receipt joins the request to that task and worktree and records the completed guarded call

#### Scenario: Prompt text cannot grant graph authority

- **WHEN** a prompt includes a graph declaration, or a request has a foreign, expired or replayed binding
- **THEN** it grants no graph capability and the launcher preserves the established route and approval rules
