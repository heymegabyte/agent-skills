---
description: Use /sync-claude to reconcile the portable release bundle against a reviewed agent-skills revision while preserving local edits.
argument-hint: "(no args)"
---

# /sync-claude

Update the portable files installed by `/claude-bootstrap`. Identify the reviewed agent-skills source and the last imported revision from project history before writing.

## Compare the managed paths

- Map `control-plane/ccctl.mjs` to `.claude/control-plane/ccctl.mjs`.
- Map only these `commands/` files to `.claude/commands/`.
  - `claude-bootstrap.md`, `bootstrap-status.md`, `sync-claude.md`, `ship.md`
  - `deploy.md`, `fast-fix.md`, `verify-production.md`, `rollback.md`
- Compare committed source bytes, prior imported bytes and the current destination. Include staged, unstaged and untracked paths. Reject symlinks in destination paths and nonregular files.
- Skip identical content. If the prior import is unknown or a local file diverged, preserve it and report the conflict. Respect intentional local deletions. Use bootstrap for new installations.

## Apply and verify

- Review the full diff before applying the bundle. Resolve conflicts before replacing dependent files. Leave the site manifest, registry, settings, plugins, agent profiles and unrelated commands untouched.
- Recheck file identity before each write. Keep a recovery copy of changed destinations. On failure restore only files still matching this run’s writes.
- Run `/bootstrap-status` and the registry-free planning check in `/claude-bootstrap`. Compare filenames and bytes on a second pass. A version number alone cannot prove all commands match.
- Report source revision, updated and preserved paths, unresolved conflicts and verification results. Never push or deploy as a side effect of copying the bundle.
