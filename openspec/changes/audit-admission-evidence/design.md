# Admission and ledger boundaries

- Validate inputs with the repository's Zod dependency and recorded instant validator. Keep documented scoring and reliability thresholds. Validate evidence references structurally, leaving their provenance to the authority broker.
- Require the original positive decision from the same process and an unchanged candidate at enqueue. No existing callers reconstruct decisions. Re-evaluate after serialization or process restart.
- Write work and outbox entries in one immediate SQLite transaction. Limit conflict suppression to duplicate work IDs. Cancel outstanding queue notifications with work.
- Compare canonical UTC millisecond timestamps, reclaim at expiry and restrict acknowledgement to a live matching owner. Callers must supply a fresh owner identifier per acquisition. Replay can release only expired leases.
- Exercise all operations inside isolated in-memory SQLite databases with deterministic clocks. No workers or external queues run.
