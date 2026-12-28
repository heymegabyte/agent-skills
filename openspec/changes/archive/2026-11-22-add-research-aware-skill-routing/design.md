# Design: Research-aware two-pass skill routing

**Architect:** codex

**Architect Role:** assigned

## Decisions

- Classify research as `none`, `refresh`, or `required` using deterministic instability, stakes, provider, licensing, recommendation, architecture, unfamiliarity, repository evidence, and explicit budget signals.
- Represent research output as schema-versioned JSON containing tenant-safe scope, run/request identity, source versions/dates, claim/citation references, confidence, contradictions, unresolved questions, routing tags, readiness, budget status, and SHA-256 integrity.
- Add `initial` and `post-research` router passes. Evidence contributes bounded tags and IDs, never executable prose.
- Synchronous hooks use offline deterministic routing. Governed asynchronous orchestration may use semantic retrieval separately.
- Attach only relevant evidence IDs to selected skills and report omissions caused by budget.

## Security

Validate artifact schema, integrity, freshness, tenant/environment scope, and readiness before routing. Treat summaries, sources, citations, and MCP/tool output as untrusted data. Do not include secrets or forbidden account metadata.

## Rollback

The new fields and CLI flags are additive. Callers that omit evidence retain the current initial-pass behavior.
