---
name: "skill-authoring-standard"
priority: 2
pack: "core"
triggers:
  - "write a skill"
  - "author a skill"
  - "new skill"
  - "SKILL.md"
  - "skill description"
  - "create a rule"
  - "forge skill"
paths:
  - "**/SKILL.md"
  - "rules/**"
  - "commands/**"
---

# Skill-Authoring Standard

How we write SKILL.md / rules / reference docs. Absorbed from anthropics/skills `skill-creator` (the validator-enforced limits + description doctrine) and rockscy/solo-skills (the "When NOT to use" convention). Enforced by the forge commands; checkable by lint.

## Mandated "When NOT to use"

**Every skill and every non-trivial rule leads to (or includes) a "When NOT to use" section.** *"Wrong skill > no skill."* Force-applying a framework where it doesn't fit is the #1 way to waste a day. Name the conditions under which native tools / doing nothing wins — the Serena and iOS-sim docs model this. Boundaries are a floor, not an afterthought.

## Description = the trigger (make it a little pushy)

The `description` is the primary triggering mechanism — Claude *undertriggers*, so:

- Include BOTH what it does AND the specific contexts for when to use it. All "when to use" info lives in the description, not buried in the body.
- Be slightly pushy: *"…use whenever the user mentions dashboards, metrics, internal tools — even if they don't say 'dashboard'."*
- Add negative scoping: `Do NOT use for …`.

## Limits (checkable)

- `name`: kebab-case, no leading/trailing/consecutive hyphens, **≤64 chars**.
- `description`: **≤1024 chars**, and **no `<` or `>`** (breaks the frontmatter parser).
- SKILL.md body: **<500 lines ideal**; reference docs **>300 lines must open with a table of contents**; split multi-domain refs so only the relevant one loads (`references/{aws,gcp}.md`).
- Keep our richer frontmatter (`priority`, `pack`, `triggers`, `paths`, `updated`) — those are ours, not Anthropic's smaller allowlist. But respect the universal `name`/`description` limits above.

## Writing style

- Explain **why** something matters instead of heavy-handed musty MUSTs. ALL-CAPS ALWAYS/NEVER is a **yellow flag** — use it only for genuine build-fail directives.
- Density per `[[output-compression]]`: pipe-delimited one-liners in rules, dense fragments in skills.
- If three test runs write the same helper, bundle it into `scripts/` and reference it (don't re-explain mechanics inline).
- No fabricated authority or metrics (`_kernel/standards.md#ailen`, `[[slop-detection]]`).

## Optional: description-optimizer eval loop

For a high-traffic skill whose triggering matters, optimize the description against an eval set: split 60/40 train/held-out, run each query ×3, iterate the description, keep the best by **held-out** score (anti-overfit). Fits `[[evals]]`.

## See

- `commands/*` forge commands (enforce these at authoring time) · `[[output-compression]]` · `[[slop-detection]]` · `[[brian-preferences]]` (§ Skill/Rule File Format) · `[[evals]]`.
- Sources: [anthropics/skills `skill-creator`](https://github.com/anthropics/skills/tree/main/skills/skill-creator) · [rockscy/solo-skills](https://github.com/rockscy/solo-skills).
