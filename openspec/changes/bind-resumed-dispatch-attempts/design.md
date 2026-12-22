## Decisions

- Use the existing monotonic attempt counter. Keep the dispatch ID stable for deduplication across retries.
- Accept an omitted attempt only for the first execution. Reject explicit mismatches even on the first execution. Check ownership and attempt before applying responsibility receipts.
- Check resume against recorded execution heartbeats, including completion timestamps, before any recovery actions. Accept equality. Keep the writer lease and context checks independent.
- Require positive safe integer millisecond thresholds. Compare exact elapsed milliseconds at the reassignment boundary.

## Limits

The attempt counter identifies a generation locally. It cannot authenticate a worker or undo a remote effect. Record provider receipts and verify underlying work separately.
