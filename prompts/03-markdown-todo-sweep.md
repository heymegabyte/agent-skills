# Markdown TODO Sweep

## Trigger phrases

- "find all TODOs"
- "sweep for unchecked"
- "what's deferred"
- "find open tasks in docs"
- "sweep for FIXMEs"

## When to use

You need an inventory of unfinished work in Markdown before planning or release.

## When not to use

You need source-code analysis or permission to implement the findings.

## Full reusable prompt

```text
Inventory deferred work in Markdown without changing files or external tasks. Resolve the repository root and requested scope. List tracked and nonignored untracked files once using git ls-files --cached --others --exclude-standard -z. Include nested docs and hidden project directories. Do not follow external symlinks. Report exclusions and unreadable files.

1. Inspect each Markdown file, including comments. Find TODO, FIXME, HACK, WORKAROUND, TBD, pending decisions, incomplete lists and unchecked task items, including nested lists.
2. Distinguish active tasks from examples, templates, checked items, generated reports and historical records. Confirm ambiguous phrases in context. Keep informational matches in a separate count.
3. Count one physical task once even when it has multiple markers. Keep all applicable labels. Record path, line, sanitized excerpt, scope and owner if known.
4. Use attributable history for dates, otherwise record unknown. Never infer task age from a checkout timestamp.
5. Reconcile totals by file and type, flag blockers and state whether the scan was complete. Never treat an incomplete scan as zero work.
```

## Expected outputs

File | Line | Labels | Evidence | Status | Date basis

## Verification checklist

- [ ] Nested task lists and example-only matches were checked separately.
- [ ] Unique task counts reconcile with included files and documented exclusions.

## Related skills

- `markdown-todo-sweep`

## Last updated

2026-12-21

For engineering and audit work, apply the [parallel dispatch policy](../rules/parallel-multi-swarm-orchestration.md). Run independent work concurrently and assign all suitable work to OpenCode with DeepSeek via LiteLLM when it improves delivery time at the required quality. Use Codex, Gemini, or Claude for work that materially benefits from premium capability or independent review.
