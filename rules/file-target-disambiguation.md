---
last_reviewed: 2026-06-29
superseded_by: null
name: file-target-disambiguation
priority: 2
pack: core
triggers:
  - "where does this file go"
  - "should I put this in the plugin"
  - "CI workflow"
  - "github/workflows"
  - "wrangler.toml"
  - "which repo"
  - "agent-generated file"
paths:
  - "~/.claude/plugins/heymegabyte-agent-skills/**"
  - ".github/workflows/**"
  - "wrangler.toml"
  - "package.json"
---

# File Target Disambiguation

Resolve the owning repository and intended consumer before generating or moving files.

## Files that belong in the PLUGIN repo

Maintain reusable instructions in the agent-skills source checkout, numbered skills under `NN-name/`, shared rules under `rules/` and generators in `bin/`. Resolve shared installed resources from `~/.agentskills/`. Regenerate client mirrors through the installer.

## Files that belong in the CONSUMING PROJECT

Keep project workflows, configuration, bindings, assets, tests and verification scripts beside their consumers. For existing Actions files follow the [manual-only policy](github-actions-manual-only.md).

## Explicitly ambiguous (decide case-by-case)

Keep reusable runtime libraries in `@theme.tools/*` and host provisioning in install.doctor. Maintain shared templates in their source repository and seed projects once. Review divergence before updating consumers.

## Decision rule (one sentence)

Choose the repository whose release owns the behavior and verify its actual consumers.

## Anti-patterns

Never treat a plugin cache as an editable checkout or overwrite a customized project file with a generated default.

## Verification (before writing a generated file)

Resolve symlinks and check `git rev-parse --show-toplevel`, `git worktree list` and `git status -sb`. Verify the destination parent and inspect the resulting diff, including new files.

## See

See `[[drift-detection]]` and `[[main-only-branch]]`.
