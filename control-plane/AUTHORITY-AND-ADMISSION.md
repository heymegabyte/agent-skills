# Authority and admission operations

`ToolAuthorityBroker` synchronizes Paperclip Tool Gateway profiles into a default-deny call-time decision point. Policies bind tool, actor, project, risk, argument conditions, and rate limits. `simulate` replays historical envelopes without executing tools or consuming rate limits and reports deterministic canonical hashes. Secret values remain behind run-bound aliases and are returned only by a live, unexpired, trust-satisfying grant; audit records never contain the value. Earned trust is exact-envelope and time bounded, and schema drift, anomalies, SLO burn, or regressions revoke it immediately.

`DurableWorkLedger` atomically writes a deduplicated work item and its outbox event. Dispatchers lease and terminally acknowledge outbox records; workers separately lease work. Expired leases are reclaimable, nonterminal records can be replayed, and cancellation is explicit. Operators inspect `inspect()` for state, attempts, score, and the admission explanation. Acknowledged records are terminal and cannot be replayed.

Admission evaluates commitment class, priority, value, urgency, deadline, dependency readiness, risk, cost, capacity, and verification. WIP limits apply independently to company, project, agent, provider, and repository. Commitment and repair classes receive deterministic precedence. Optional recursive expansion requires evidence, value, novelty, reversibility, verification, and healthy reliability; incidents or error-budget burn pause it automatically.

Queue recovery procedure:

1. Inspect queue state and explanations; identify expired leases or a reliability gate.
2. Replay only a nonterminal work or outbox record using its stable identifier.
3. Cancel obsolete work explicitly; cancellation prevents future leases.
4. Acknowledge only after the logical side effect or work result is durably recorded.
5. Preserve committed/repair precedence; optional work remains eligible only under healthy admission policy.
