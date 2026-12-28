# Index verification

- Offline vector fixtures reproduced stale index reuse. Description and model edits now invalidate the cached entry. Changes outside the truncated input reuse it.
- Tested deleted rows, trigger-only changes, malformed vectors, mid-generation changes, model failure and transaction rollback after a simulated database write failure.
- No paid requests or live database operations were required. Real provider response quality remains outside these tests.
