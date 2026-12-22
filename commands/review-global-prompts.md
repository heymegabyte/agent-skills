---
description: "Review effective client instructions for conflicts and duplicated or stale guidance."
argument-hint: "[focus area, optional]"
disable-model-invocation: true
---

Audit global prompt config for contradictions, staleness, and duplication.

**Purpose** — keep `~/.claude/CLAUDE.md` + `~/.agentskills/rules/*` internally consistent and lean.

**When to use** — periodically, or after several rules were added in quick succession.

**Inputs** — `$ARGUMENTS` (optional focus area); else sweep the whole rule mesh.

Check for:

- Contradictions — two rules giving conflicting guidance (resolve via [[brian-preferences]] conflict order).
- Stale guidance — dated tech, retired models, deprecated patterns.
- Duplication — same guidance in 2+ places (consolidate to the canonical owner, leave a link to the owner).
- Orphan cross-links — a named link pointing to a missing file.
- Density drift — paragraphs where bullets belong per [[brian-preferences]] file format.

Use `node bin/audit-contradictions.mjs --json` and `node bin/audit-crosslinks.mjs --json` in the selected source checkout. Compare the full text, conditions, client, ownership and effective scope before deciding whether two instructions conflict. Distinguish project overrides from shared defaults and provider-controlled behavior.

Report each issue with source, evidence, decision and owner. For approved edits change the canonical source, regenerate projections and repeat the checks on the same scope. Preserve unrelated user settings and verify actual client discovery before claiming propagation.
