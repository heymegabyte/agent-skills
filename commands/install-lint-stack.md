---
name: install-lint-stack
description: Preview or install lint configs, missing Node tools and project-local Git hooks while preserving existing project settings.
argument-hint: "[project-dir] [--dry-run] [--config-only | --install-deps] [--replace]"
user-invocable: true
---

# /install-lint-stack

Use Bash and Node 24 with an installed Agent Skills distribution or a checkout with its dependencies installed. Start at the project root.

## Invocation

```bash
bash ~/.agentskills/bin/install-lint-stack.sh . --dry-run
bash ~/.agentskills/bin/install-lint-stack.sh .
```

- Substitute a quoted project directory for `.` to operate elsewhere. Review the plan before setup in an existing repository.
- Use `--config-only` to write files and missing scripts without installing tools or changing Git settings.
- Use `--install-deps` to install missing system tools with Homebrew. Regular setup already adds missing Node dependencies.
- Use `--replace` only to reset matching templates, managed scripts and the Commitizen adapter. Alternate config filenames and existing Python metadata stay intact.

## What it does

1. Check package metadata, lockfile agreement and destination paths before writes.
2. Save changed originals and package manager inputs under a unique `.lint-stack-backup-*` directory.
3. Copy missing configs and helpers. Add Ruff defaults for top-level Python files and Hadolint settings for Dockerfiles.
4. Use npm, pnpm, Yarn or Bun for missing direct dependencies. Existing declared versions may need a separate compatibility review.
5. Set up hooks only in an eligible Node project at its Git root. Check existing hook managers separately.

## Verify and recover

- Inspect the diff and run the project's lint script on a clean working tree. Generated fixers modify files and may stage changes.
- Use `npm run commit` with the generated adapter for a guided commit. Publishing requires separate release configuration and authorization.
- If installation fails, inspect the error and the printed backup path. Restore selected originals, review newly created files and rerun after resolving the cause.
- A successful configuration pass leaves dependency installation and hook activation to the caller when `--config-only` is set.

## Self-improving — codify novel findings

- Review completed logs with `/improve-lint`. Reproduce a recurring finding with positive and negative examples.
- Test local rules before adding them to `templates/lint-stack/semgrep-custom/`. Document the incident in `rules/lint-doctrine.md`.
- Consult `templates/lint-stack/README.md` for stage details and project prerequisites.
