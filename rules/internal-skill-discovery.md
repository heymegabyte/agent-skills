---
name: internal-skill-discovery
description: Internal Skill Discovery
pack: "core"
priority: 3
triggers:
  - "skill listing"
  - "internal skill"
  - "metadata.internal"
paths:
  - "rules/internal-skill-discovery.md"
last_reviewed: 2026-06-28
superseded_by: null
---

<!-- TOKEN_MARKER: ~1.2k tokens -->

# Internal Skill Discovery

The [Agent Skills specification](https://agentskills.io/specification) allows custom metadata. Check the installed client's discovery behavior before relying on an internal flag.

## Internal metadata

```yaml
metadata:
  internal: "true"
```

- The `skills` CLI can filter internal skills during discovery. Version 1.11.0 recognizes the string above and boolean true.
- For that CLI, `INSTALL_INTERNAL_SKILLS=1` enables inclusion. Check the local list with and without the setting.
- This field provides no guarantee about prompt loading, access control or another client's menu.

## Which skills should be internal

Use the marker for infrastructure that would confuse users as a standalone workflow.
The source `01-operating-system/SKILL.md` marks its coordination guidance internal. The generated Codex catalog uses its own metadata subset.
Verify each client separately. In Claude Code, check [skill invocation controls](https://code.claude.com/docs/en/skills) for menu visibility.

## Source

Compare [the skills CLI](https://github.com/vercel-labs/skills) with `spec/AUTHORING.md` and the generated files under `.agents/skills/`.
