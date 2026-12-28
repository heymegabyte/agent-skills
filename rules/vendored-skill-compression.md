---
last_reviewed: 2026-12-14
superseded_by: null
name: "vendored-skill-compression"
priority: 2
pack: "core"
triggers:
  - "vendor a skill"
  - "third-party skill"
  - "absorb skill"
  - "integrate plugin"
  - "import skill"
  - "vendor superpowers"
paths:
  - "**/SKILL.md"
  - "rules/**"
---

# Vendored-Skill Compression

Condense third-party skills, plugins and documentation into house style before committing them to `~/.agentskills` in the same turn. Preserve the technique and all required notices.

## The law

1. Check the upstream license and record the source URL and revision before adapting the material. Resolve unclear reuse rights first.
2. Keep judgments, thresholds, exceptions and non-obvious examples. Remove explanations the reader can infer.
3. Link stable public documentation and local references. Explain only the project-specific differences.
4. Merge overlapping techniques into the canonical owned rule with attribution per `[[repo-folder-hygiene]]`.

## How (ordered, most load-bearing first)

1. Remove introductory definitions of familiar tools and methods.
2. Replace public documentation with a link and 5–15 lines explaining the relevant exceptions or changes.
3. Put the highest-impact constraint first. Number requirements in priority order.
4. Write one imperative idea per bullet in at most two lines. Cut filler such as `make sure` and `in order to`.
5. Keep `SKILL.md` as a short index with clear triggers. Link directly to sibling references and specify when to read each.
6. Use a direct engineering voice and concrete checks.
7. Record provenance in the pack's `NOTICE.md`. Retain license text, file headers, change notices and attribution wherever the license requires them.

## Acceptance

- Check `SKILL.md` and supporting docs with `node bin/check-skill-length.mjs`. The default limits are 250 and 350 lines respectively.
- Confirm the public sources resolve, every merge is attributed and required notices survive in the distributed package.
- Compare a representative task and an edge case before and after compression. Preserve behavior and review the result for house style.

## See

- `[[instruction-compression-playbook]]` and `[[prompt-as-training-signal]]` cover editing and feedback.
- `retrospectives/arc-2026-06-29-superpowers-absorption.md` records the Superpowers example.
