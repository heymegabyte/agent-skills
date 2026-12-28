# Proposal: Research-aware two-pass skill routing

**Architect:** codex

**Architect Role:** assigned

## Problem

Prompt hydration currently emits a flat evidence list and invokes `skill-router.py` independently with the original prompt. The router has deterministic triggers, fingerprints, dependency expansion, lexical/semantic retrieval, and budgets, but no versioned research decision, evidence artifact, freshness/risk/readiness policy, relevant-evidence selection, or explicit post-research pass. The synchronous hook can also exhaust its deadline while attempting secret-backed embeddings.

## Outcome

Keep `bin/skill-router.py` canonical while adding deterministic research-need classification, a tamper-evident routable evidence artifact, initial/post-research routing passes, per-skill relevant evidence IDs, bounded context, and offline synchronous routing. Durable execution remains owned by `@theme.tools/crawl-research`; agent-skills owns routing behavior and schemas.

## Scope

- Extend canonical prompt hydration output and schema additively.
- Extend `skill-router.py` CLI and result with evidence/pass context without conflating skill routing with model routing.
- Add false-positive/negative, stale/tampered/cross-tenant, dependency, ambiguity, and budget evaluation fixtures.
- Preserve generated adapters as generator output; do not hand-edit mirrors.

## Dependencies

The canonical evidence shape aligns with `@theme.tools/crawl-research` schema version `1.0.0`. Network research execution is outside the synchronous hook. Consumer execution requires an authenticated theme.tools adapter and remains distinct from local routing tests.
