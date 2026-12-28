# Docs Compression

## Trigger phrases

- "compress docs"
- "clean up docs"
- "docs are too verbose"
- "reduce documentation size"
- "cut the noise in docs"

## When to use

Long or repetitive documentation obscures operational decisions.

## When not to use

The document is an immutable record, a required legal text or generated output whose source is elsewhere.

## Full reusable prompt

```text
Shorten the authorized documentation without changing its meaning. Identify readers, the canonical source, inbound links and the actual task each section supports.

1. Record the original line count and a preservation checklist. Include decisions and rationale, commands and flags, warnings, examples, versions, dates, links, security boundaries, configuration, exit codes, deferred items and migration constraints.
2. Remove repeated explanations and filler. Keep one authoritative explanation with links from other locations. Retain history that explains an exception or recovery procedure.
3. Preserve heading anchors or update every known caller. Leave quoted contracts, license language, machine-readable blocks and significant whitespace intact.
4. Compare the rendered result and raw diff. Verify relative links and code fences. Test commands only in an authorized isolated environment.
5. Report before and after line counts and any intentionally retained repetition. Never remove a requirement to meet a percentage target.
```

## Expected outputs

File | Lines before and after | Preserved decisions | Link and example checks

## Verification checklist

- [ ] All required behavior and warnings survive the edit.
- [ ] Readers can still follow the documented procedure and references.

## Related skills

- `docs-compression`

## Last updated

2026-12-21

For engineering and audit work, apply the [parallel dispatch policy](../rules/parallel-multi-swarm-orchestration.md). Run independent work concurrently and assign all suitable work to OpenCode with DeepSeek via LiteLLM when it improves delivery time at the required quality. Use Codex, Gemini, or Claude for work that materially benefits from premium capability or independent review.
