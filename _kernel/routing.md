# Skill routing

Start with the [task and file index](../_router.md). The [router](../bin/skill-router.py) considers the prompt, project, tool, installed metadata and recent session history.

## Inspect an initial route

Run from the skills checkout with Python and the repository dependencies. Replace the project path with the directory to evaluate.

```bash
python3 bin/skill-router.py route 'Plan independent OpenSpec changes' \
  --cwd /absolute/path/to/project --pass initial --offline
```

- `--offline` skips semantic ranking. For reproducible comparisons, use the same checkout, project, session state and `EMDASH_ROUTER_BUDGET`.
- Inspect `selected` for IDs, reasons and evidence IDs. Read the applicable source before acting. The `shortlist` shows up to 15 selected IDs.
- Compare `total_tokens` with `budget`. Review `dropped_for_budget` and `deferred_references` for omitted instructions relevant to the task.
- Resolve `dependency_errors` before relying on affected guidance. A successful command can still report missing dependencies.

## Interpret packs

- Naming a [pack](../_packs/README.md) such as `core`, `content` or `infra` makes its routable members candidates. An ordinary matching word can expand a pack.
- A trigger on one member alone does not expand these three packs. The router limits automatic sibling expansion to selected other packs.
- The router excludes `bin/` scripts. Run required checks separately using their documented commands. Pack selection grants no execution permissions.

## Use research and client context

- A `--pass post-research` route requires `--evidence`, `--tenant` and `--environment` matching the validated artifact. Correct scope mismatches before retrying.
- Claude's configured [prompt hook](../bin/prompt-hydration-hook.mjs) can attach context. Check the [entrypoint inventory](../config/prompt-hydration-entrypoints.json) for explicit wrappers.
- During split synthesis a configured host can consult the [local slice router](../bin/local-slice-skill-router.ts). Update stale instructions in their owning source.
