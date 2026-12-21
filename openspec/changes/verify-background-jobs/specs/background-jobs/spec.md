## Purpose

Keep background work safe to retry by tracking durable handoffs, matching approvals to requests and preserving operation identity.

## ADDED Requirements

### Requirement: Durable job contracts

The catalog SHALL use the Inngest v4 trigger shape, stable business keys, named Cloudflare waits and correlated approval decisions. A job SHALL acknowledge only a successful durable handoff.

#### Scenario: A consumer receives mixed outcomes

- **WHEN** a batch contains one successful item and one transient failure
- **THEN** only the successful item is acknowledged and the failed item is retried.

#### Scenario: An approval is missing or unrelated

- **WHEN** the wait expires or the decision refers to a different request
- **THEN** the workflow does not enqueue the approved operation.

#### Scenario: A retry arrives after a committed effect

- **WHEN** an invoice update or an approved action is replayed
- **THEN** the durable writer receives the same operation key for that occurrence.
