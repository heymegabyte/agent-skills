# One-way and two-way decisions

Use [the decision rule](../rules/one-way-two-way-doors.md) before irreversible work. Classify the most consequential effect. An unknown recovery path counts as one-way. Preserve the decision in an [architecture decision record](documentation-as-code.md#adr-format).

Record the decision, type, owner, affected parties, alternatives, strongest objection, supporting evidence, confidence, stop conditions, approval and whether to proceed. Confidence alone cannot authorize an irreversible action.

## Worked example

- **Decision** — Evaluate moving a tenant rate limiter from Workers KV to a Durable Object.
- **Type** — A shadow comparison with isolated data and verified cleanup can be reversible. Cutting over live counters is one-way until continuity and recovery are demonstrated.
- **For** — KV is eventually consistent. Concurrent read-modify-write requests can admit excess traffic. One object per authorized scope can coordinate updates.
- **Against** — A hot tenant can saturate the object. Incorrect keying can mix tenants. Resetting live counters can temporarily relax enforcement.
- **Alternative** — Compare the platform rate limiter against the required consistency and scope before adopting a custom counter.
- **Evidence** — Replay concurrent requests across locations in an isolated fixture. Measure allowed totals, tail latency, error handling and cost. Test recovery during a partially consumed window.
- **Counterargument** — Still open until both counter continuity and operational limits have evidence.
- **Confidence and approval** — Below the project decision threshold pending those checks. Record the responsible owner and specific authorization before cutover.
- **Proceed** — Only with authorized reversible evaluation. Stop on cross-tenant attribution, excess admissions, missing recovery evidence or budget breach.
