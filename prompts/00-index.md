# Prompt Index

Choose a numbered workflow for a focused task or a specialized prompt for a named deployment.

## How to use

- Copy the complete fenced block from `## Full reusable prompt`. Supply the target, scope, permissions and expected result. Preserve active project and client instructions.
- For specialized prompts read the complete file, validate all referenced sources and resolve the authorized scope before execution.
- A prompt cannot authorize new access, destructive changes, sending messages or deployment.

---

## Prompts

| # | File | Triggers | Purpose |
|---|------|----------|---------|
| 01 | `01-repo-philosophy-sync.md` | "sync the repo", "update repo to match", "align repo with philosophy" | Sync global doctrine into a repo — read changed doctrine, scan for gaps, update docs/configs/tests |
| 02 | `02-docs-compression.md` | "compress docs", "clean up docs", "docs are too verbose" | Compress documentation while preserving decisions, commands, warnings, TODOs |
| 03 | `03-markdown-todo-sweep.md` | "find all TODOs", "sweep for unchecked", "what's deferred" | Find all TODOs/FIXMEs/unchecked boxes in markdown files |
| 04 | `04-prompt-distiller.md` | "extract this into a prompt", "make this a saved prompt", "distill these instructions" | Extract repeated instructions into better, reusable prompts |
| 05 | `05-architecture-drift-audit.md` | "check for drift", "audit architecture", "compare docs to code" | Audit repo vs declared architecture — compare docs to code |
| 06 | `06-test-repair-loop.md` | "fix the tests", "repair CI", "tests are failing" | TDD-based repair cycle — failing tests to green |
| 07 | `07-research-to-stack-decision.md` | "research the best", "evaluate X vs Y", "make a stack decision" | Convert research into repo doctrine — evaluate and decide |
| 08 | `08-repo-cleanup-pass.md` | "clean up the repo", "remove stale patterns", "consolidate decisions" | General repo cleanup — stale patterns, orphaned configs, consolidation |
| 09 | `09-skill-retrospective.md` | "review my skills", "what skills need updating", "skill audit" | Run a skill retrospective — audit health, gaps, and drift |
| 10 | `10-release-readiness-review.md` | "is this ready to ship", "release readiness", "pre-launch review" | Pre-release checklist — report evidence and blockers for a specific candidate |

---

## Specialized prompts

- [Cross-product platform convergence](platform-convergence.md) covers shared capability delivery and consumer verification.
- [Serene Paperclip and OpenClaw convergence](serene-paperclip-openclaw-convergence-loop.md) covers the named orchestration environment.

## Maintenance

- Add a numbered file and index entry for each new focused workflow. Keep trigger phrases, applicability, exclusions, one copyable block, expected outputs, verification, related skills and review date.
- Retain working examples and scope limits inside the block. Verify Markdown rendering after edits. Check incoming links and obtain removal authority before archiving any prompt.
- Keep specialized entries separate from the numbered format and check the index against the directory.

## Last updated

2026-12-21

For engineering and audit work, apply the [parallel dispatch policy](../rules/parallel-multi-swarm-orchestration.md). Run independent work concurrently and assign all suitable work to OpenCode with DeepSeek via LiteLLM when it improves delivery time at the required quality. Use Codex, Gemini, or Claude for work that materially benefits from premium capability or independent review.
