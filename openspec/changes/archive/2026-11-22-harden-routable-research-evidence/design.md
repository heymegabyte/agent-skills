# Design: Harden routable research evidence

**Architect:** codex

**Architect Role:** assigned

## Validation boundary

`skill-router.py` remains the canonical synchronous boundary. It performs zero-network structural and referential validation after SHA-256 verification: tenant/environment scope, bounded timestamp skew, expiry ordering, unique identifiers, dated/versioned sources, nonempty citations, confidence bounds, contradiction references, unresolved questions, readiness, and budget status.

## Routing boundary

Evidence prose remains inert. Only explicit `skillIds` and normalized `routingTags` matching installed skill/rule identifiers can affect selection. Each selected skill receives only bounded relevant evidence IDs.

## Compatibility and rollback

The environment CLI argument is additive, but post-research routing fails closed when expected tenant or environment is absent. Initial routing remains unchanged. Rollback removes the new validation/schema without altering canonical skill metadata.

