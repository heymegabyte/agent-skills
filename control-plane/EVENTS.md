# Control-plane events

`DurableEventInbox` normalizes assignment, comment, approval, dependency,
deadline, failure, and cancellation signals into a SQLite inbox. Producers must
provide stable idempotency and correlation identities. Consumers take expiring
leases, coalesce only compatible events, and acknowledge after the target wake
is durably accepted.

Authority, budget, and circuit gates run before delivery. A denial leaves the
event replayable and records the suppression reason. Terminal acknowledgement
cannot be replayed. Operators may call `replay(key)` only for non-terminal
records after inspecting the original failure.

The supervisory heartbeat is intentionally low-frequency. With no pending
events or drift findings it emits an `idle no-op suppressed` receipt, reports
zero estimated cost, and launches no downstream agent.
