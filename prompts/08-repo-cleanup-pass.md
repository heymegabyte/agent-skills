# Repo Cleanup Pass

## Trigger phrases

- "clean up the repo"
- "remove stale patterns"
- "consolidate decisions"
- "spring cleaning"
- "tidy up"

## When to use

An authorized cleanup should remove verified obsolete artifacts or consolidate duplicated configuration.

## When not to use

A concurrent refactor or unclear ownership prevents reliable attribution.

## Full reusable prompt

```text
Review the selected repository for safe cleanup. Start with git status --porcelain=v1 -z --untracked-files=all and git worktree list --porcelain. Preserve unpublished commits, user edits, evidence, untracked data and other sessions.

1. Inventory suspected duplicates, backups, generated files, old configs and stale dependency or deployment references. For each, check tracked state, ownership, history, precedence, dynamic imports, scripts and packaging.
2. Identify the source of truth. Test regeneration in isolation before removing generated output. Preserve migrations, example environment files, lockfiles and recovery copies unless their replacement and removal are explicitly verified.
3. Record the proposed action, impact and recovery path per item. A filename, missing import or age alone cannot authorize deletion. Avoid blanket cleanup, forced removals and changes to live infrastructure.
4. Apply only confirmed, authorized edits in coherent groups. Compare the resulting diff and run affected configuration, build, packaging and behavior checks.
5. At closeout verify that temporary resources are task-owned, idle and recoverable. Use git worktree remove only for eligible Git-managed worktrees. Close app-managed entries through the app after the owner exits. Leave unclear resources intact.
```

## Expected outputs

Path | Owner | Evidence | Action | Verification | Retention reason

## Verification checklist

- [ ] Unrelated work, rollback material and active resources remain intact.
- [ ] Rebuilt outputs and consumed configurations still work.

## Related skills

- `docs-compression`

## Last updated

2026-12-21

For engineering and audit work, apply the [parallel dispatch policy](../rules/parallel-multi-swarm-orchestration.md). Run independent work concurrently and assign all suitable work to OpenCode with DeepSeek via LiteLLM when it improves delivery time at the required quality. Use Codex, Gemini, or Claude for work that materially benefits from premium capability or independent review.
