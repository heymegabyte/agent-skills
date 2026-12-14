---
priority: 3
triggers: ["hook incident", "supremacy wars", "vendored-skill compression bypass"]
name: "supremacy-wars"
last_reviewed: 2026-06-29
superseded_by: null
pack: "core"
---

# Supremacy Wars

Hooks > rules > skills > prompts. Every time a hook catches what CLAUDE.md said but the model ignored, it goes here.

---

## 2026-06-29 — Vendored-skill compression bypass

**What CLAUDE.md said:** "Every prompt is a gradient" (prompt-as-training-signal). When user re-prompts on the same surface, the prior turn under-delivered. Extract the lesson and write it to the durable layer BEFORE doing the requested work.

**What the model did instead:** Shipped the vendored skill verbatim on pass 1. When asked "Now make me a compression rule too," it created `rules/vendored-skill-compression.md` — but the rule restated the requirement rather than extracting why the first pass was wrong. The gradient was "you shipped raw; you should have compressed" — but the written rule was "compress vendor skills" not "why did you skip compression on pass 1?"

**Detection:** The repeated request exposed the omission. No hook execution log accompanies this account. Record exit codes only from observed command hook runs.

**Suggested reminder:** Compare what shipped with what the user asked for and record the missed decision.

---

## Future entries

Use this template:

```markdown
## YYYY-MM-DD — <incident name>

**What CLAUDE.md said:** ...

**What the model did instead:** ...

**Which hook caught it:** ... (hook name / exit code)

**Hook stderr reminder:** ...
```
