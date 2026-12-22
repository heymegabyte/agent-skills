# SKILL.md Authoring Spec

Use the [Agent Skills specification](https://agentskills.io/specification) for portable skills. This repository adds catalog fields and client-specific projections.

## Frontmatter fields

Start a portable `review-links/SKILL.md` with this example. Keep the opening delimiter on the first line.

```yaml
---
name: review-links
description: "Use when checking relative Markdown links before publishing a guide. Report missing local files and the referring lines."
compatibility: "Requires read access to the documentation checkout."
metadata:
  version: "1.0"
---
```

### Field rules

| Field | Required | Constraints |
|---|---|---|
| `name` | Yes | 1–64 lowercase ASCII letters, digits or single separating hyphens. Match the portable parent directory. |
| `description` | Yes | 1–1024 characters. State the trigger, task and expected result. |
| `license` | No | State the applicable license or refer to a bundled license file. Verify redistribution rights. |
| `compatibility` | No | Up to 500 characters. Include only relevant environment constraints. |
| `metadata` | No | Map strings to strings. Quote values such as `"true"` and `"1.0"` to keep their YAML types. |
| `allowed-tools` | No | Experimental space-separated list. Confirm client support before relying on it. |

Use `^[a-z0-9]+(?:-[a-z0-9]+)*$` plus the length check for portable names. A single letter is valid. Consecutive hyphens are invalid.

### Repository extensions

- Numbered category sources use a local prefix, for example `01-operating-system/SKILL.md` declares `operating-system`. Retain the prefix in the checkout.
- The numbered category checks require `priority` and `pack` alongside `name` and `description`. Match the relevant pack and list local Markdown submodules when applicable.
- Review `bin/lib/skill-catalog.mjs` for included roots. Adding an arbitrary directory under `skills/` alone does not enroll it in every generated catalog.
- Use `metadata.internal: "true"` as a nested metadata entry where appropriate. Verify visibility using `rules/internal-skill-discovery.md`. A discovery filter grants no access control.

## Tool scope

```yaml
allowed-tools: Read Glob Grep
```

- Omit unused tools. Follow the [Claude Code skill settings](https://code.claude.com/docs/en/skills) for that client.
- Check the active [permission rules](https://code.claude.com/docs/en/permissions) before using shell patterns or MCP tools. Syntax and matching differ across clients.
- Test an allowed operation and a denied operation with harmless fixtures. Never infer authorization from skill discovery.

## Body conventions

Keep the main file under 500 lines when practical. Aim for a short procedure that names the inputs, intended output, failure handling and verification.

1. Put discovery cues in the description. Use the body for operational steps.
2. Link directly to each required reference from `SKILL.md` and say when to load it.
3. Document script prerequisites, arguments, side effects and exit behavior. Resolve bundled resources relative to the skill directory.
4. Reference shared policy once. Make essential instructions accessible even if the client cannot resolve wiki links.

For the link review example, ask for a Markdown file and its checkout root. Resolve relative paths from the referring file. Report missing targets with file and line, and list unchecked external links separately.

## Naming conventions

| Context | Convention |
|---|---|
| Portable skill | `review-links/SKILL.md` |
| Helper | `scripts/check-links.py` |
| Supporting guide | `references/link-rules.md` |
| Agent definition in this checkout | `agents/kebab-case.md` |
| Command definition in this checkout | `commands/kebab-case.md` |

## Optional directory structure

```text
review-links/
├── SKILL.md
├── scripts/check-links.py
├── references/link-rules.md
└── assets/report-template.md
```

Only `SKILL.md` is required by the portable format. Include each referenced resource in the distributed artifact and test it from the installed location.

## Subagent behavior

For a coordination skill, state which role can launch workers and how a worker should return results. Treat `<SUBAGENT-STOP/>` as a local convention. A comment or marker alone cannot enforce a runtime restriction.

Use supported [subagent controls](https://code.claude.com/docs/en/sub-agents) where available. Test direct and delegated invocation to verify that a worker cannot start an unintended recursive workflow.

## Quality bar

- Try a realistic request, a similar request outside the skill's scope and a missing-input case. Check both selection and output against [evaluation guidance](https://agentskills.io/skill-creation/evaluating-skills).
- Supply an example result. For link review, `guide.md:17 → missing ./install.md` identifies a file, line and failed target.
- Remove unfinished instructions. Attribute borrowed procedures and verify license terms before bundling third-party material.
- Run the [contributor checks](../CONTRIBUTING.md). Inspect generated metadata and check the target client's own discovery path.

## See also

- `template/SKILL.md.example` provides a starting structure. Replace all sample values, review optional fields and follow the string metadata rules above.
- [Authoring practices](https://agentskills.io/skill-creation/best-practices) and [script guidance](https://agentskills.io/skill-creation/using-scripts) cover examples and helper design.
