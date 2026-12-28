# Summarize provider-reported usage for fleet Claude runs

The Brick Labor and GitLink hosted canaries each retained a same-run Claude DeepSeek compute record with one provider usage event. The fleet metrics command currently omits those counters, making the operator extract them manually. This affects RTK requirement 16.

The owner is the active Codex integration session. Extend the existing fleet metrics summary to aggregate allowlisted input, output, and cache counters by observed Claude runtime. Require an exact run identity and one unambiguous matching usage record per run. Reject malformed counters and report run counts with the totals. Keep output byte observations independent and make no savings inference.

Acceptance requires regression coverage for valid, foreign, duplicate, and malformed compute evidence and verification using the retained hosted receipts. No changes to the provider route or private receipt format are required.

## Verification

The `--fleet-record` summary exposes `claude_provider_usage_by_runtime`. It counts only one recognized Claude compute entry with the record's exact run identity and one valid usage event. The regression suite passed all 19 fleet tests. Running the command against the retained Brick Labor and GitLink receipts reported two Claude DeepSeek runs, 237,028 input tokens, 27,748 output tokens, 4,059,648 cache-read input tokens, and zero cache-creation input tokens. Those two receipts contain two filtered commands and one confirmed persisted filtered result. Only the Brick Labor receipt confirms persistence.
