## Why

The router reopens a shared index after publishing its metadata. Another checkout can replace that index before selection finishes. An empty vector store still causes an embedding request, and weak matches suppress local retrieval.

## What Changes

- Keep selection, dependency resolution and token counts on one private copy of the discovered catalog.
- Skip provider work for an empty vector store. Restore lexical results when no semantic score qualifies and make ties deterministic.
- Enforce route argument boundaries and the existing input limit before dispatch. Reject duplicate research fields before digest verification.

## Impact

Priority is high because unrelated skills can enter a prompt and valid offline matches can disappear. Keep the SQLite schema, CLI result shape and supported routing signals. Test with temporary checkouts and simulated provider results.
