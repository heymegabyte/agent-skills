# Keep search scores and citations aligned

## Why

The existing guide can duplicate rows after a retry, assigns scores by SQL result order and loses deletion intent if a vector operation fails.

## What changes

Keep immutable chunk IDs in D1, replay mutations from durable state, rebuild ranked results by ID and validate source references before displaying an answer.

## Impact

High priority for knowledge search. Scope covers the architecture example and its local tests. The consumer supplies a corpus, Workflow, index and model configuration.
