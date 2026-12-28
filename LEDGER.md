# Ledger of reusable decisions

Append verified decisions in the source checkout. Keep historical entries intact. Earlier counts, paths and plans describe the revision at the time of each entry.

For the original re-architecture plan, consult the [historical workstream ledger](_REARCH_LEDGER.md). Check current files and tests before acting on it.

## Entry template

Record a UTC date and title, then include these details.

- Summarize the reusable signal and classification without quoting private requests.
- Identify the destination and repository-relative files changed.
- Explain why the lesson generalizes and where it does not apply.
- List synchronized repositories, verification results and remaining risks.
- After verification, add a real completion line using the [retrospective policy](retrospective-policy.md). Omit unavailable identifiers.

## 2026-06-30T04:52:00Z — Agent Operating System bootstrap

- **Trigger phrase:** "Implement a durable, self-improving agent operating system"
- **Classification:** new-capability
- **Destination:** AGENTSKILLS.md, LEDGER.md, routing-matrix.md, 3 policy files, 10 prompts, 4 templates, archives/, 8 skills, Stop hook, settings.json, CLAUDE.md, 4 project docs, 4 project skills
- **Files changed:** ~42 files created across ~/.agentskills/, ~/.claude/, and project
- **Why this belongs here:** This IS the bootstrap of the self-improving OS. Everything starts here.
- **Why this is not overfit:** Built on existing Emdash OS v6.1 infrastructure. Additive, not replacement. All routes point to existing canonical locations.
- **Repo sync performed:** yes — megabyte.space got project-level skills and agent philosophy docs
- **Verification:** JSON valid, shell syntax clean, all files exist, git diff reviewed
- **Follow-up risk:** Stop hook may need tuning after real-world use. Prompt library will need pruning within 30 days.
- **Retrospective marker:** RETROSPECTIVE_DONE session=bootstrap turn=0

## 2026-06-30T04:52:01Z — Routing matrix codified

- **Trigger phrase:** User specified exact routing rules in the operating system spec
- **Classification:** philosophy-change
- **Destination:** routing-matrix.md
- **Files changed:** ~/.agentskills/routing-matrix.md
- **Why this belongs here:** Formalizes the implicit routing that was scattered across CLAUDE.md, prompt-as-training-signal.md, and _router.md
- **Why this is not overfit:** Decision table pattern, not narrative. Easy to add rows without rewriting.
- **Repo sync performed:** no (global-only artifact)
- **Verification:** Cross-referenced against existing routing in prompt-as-training-signal.md
- **Follow-up risk:** New destination types (e.g., MCP tools as skills) may need new rows
- **Retrospective marker:** RETROSPECTIVE_DONE session=bootstrap turn=0

## 2026-06-30T04:52:02Z — Prompt library created

- **Trigger phrase:** "Maintain about 10 canonical saved markdown prompts over time"
- **Classification:** new-capability
- **Destination:** prompts/00-index.md + 10 prompt files
- **Files changed:** ~/.agentskills/prompts/*.md (11 files)
- **Why this belongs here:** Prompt library was a named gap. No equivalent existed.
- **Why this is not overfit:** 10-prompt cap with merge-before-create prevents bloat. Archives/ path for superseded prompts.
- **Repo sync performed:** yes — project docs/PROMPT_LIBRARY.md explains repo relationship
- **Verification:** All 10 prompts have trigger phrases, when/not-to-use sections, and full copy-pasteable prompts
- **Follow-up risk:** Prompts 08-10 may be too broad. Watch for under-use and archive aggressively.
- **Retrospective marker:** RETROSPECTIVE_DONE session=bootstrap turn=0
RETROSPECTIVE_DONE session=bootstrap timestamp=2026-06-30T05:14:00Z

## 2026-09-25 — Skill-library re-architecture loop, Phase 1 (forged-command collapse)

- **Trigger phrase:** `/loop` — "re-architect + compress every skill in ~/.claude and ~/.agentskills; fewer files, less space, better for AI"
- **Classification:** new-capability + drift-fix
- **Destination:** `bin/collapse-forged-commands.mjs` (new tool), `_REARCH_LEDGER.md` (new steering doc), `skills/*/SKILL.md` (local pointers)
- **Files changed:** `bin/collapse-forged-commands.mjs`, `_REARCH_LEDGER.md`, `LEDGER.md`; locally (gitignored `skills/`) removed 4,154 forged `commands/*.md` across 8 integrations + added a pointer to each `SKILL.md`
- **Why this belongs here:** First fire of the re-architecture loop. Established the map (two populations: hand-authored doctrine vs forge-generated API refs), the 14-workstream plan, and executed the largest, safest reduction: 4,720→566 md files (−88%), 406,259→92,228 lines (−77%).
- **Why this is not overfit:** The removed pages were generated, gitignored, unrouted, and duplicated by live MCP + Context7; the generator + typed clients + SKILL.md inventories remain, so it re-forges losslessly. The collapse tool is idempotent + reusable for any future forged skill.
- **Repo sync performed:** no (global agent-config only)
- **Verification:** `git status` clean pre-change; dry-run matched apply (4,154); post: `find skills -name '*.md'` = 8 SKILL.md; rules/ (160) + reference/ (42) + numbered skills untouched; all 8 SKILL.md carry the collapse pointer.
- **Follow-up risk:** Re-forge overwrites the local SKILL.md pointer (acceptable — it also restores `commands/`). Doctrine workstreams 2–14 still pending; contradiction recon must be verified per-item (fonts flag was a false positive).
- **Retrospective marker:** RETROSPECTIVE_DONE session=loop-rearch turn=1

## 2026-12-12 — Verify skill distribution from the consumer side

- The repository-wide review found inconsistent provider catalogs and broken archive links. The 26 release skills now use a common inventory. The gateway also indexes local packages.
- Check `npm run check:catalog` before release. This builds a temporary archive without lifecycle hooks and validates the extracted content. Keep entry-file checks separate from live client permissions and tool access.
- [Review scope and evidence](openspec/changes/reconcile-portable-skill-catalog/verification.md) records the pinned inventory, external sources, negative controls and remaining research gaps.

## 2026-12-14 — Pin the runtime before isolating HOME

- An isolated home changed how a Node shim resolved the runtime. A minimal PATH starting with the runtime directory still selected the wrong program for a versioned executable.
- Use the parent executable directly or link its exact path under the command name a shell needs. Reproduce lookup errors with a harmless stand-in.
- [Regression checks and rollback](openspec/changes/pin-node-in-isolated-lint-hooks/tasks.md) cover macOS and Ubuntu.
- RETROSPECTIVE_DONE session=pin-node-in-isolated-lint-hooks timestamp=2026-12-14T14:16:44Z

## 2026-12-22T08:25:09Z — Check recorded outcomes independently of file order

- A template masked later entries in the local reminder. Use the latest valid completion in bin/retrospective-reminder.mjs and retain the history in LEDGER.md.
- Use routing-matrix.md to distinguish shared lessons from client-specific behavior. Keep registration checks local.
- Six focused tests and seven isolated adapter cases passed. Publication and local installation were pending at review time. No other repository was synchronized.
- RETROSPECTIVE_DONE timestamp=2026-12-22T08:25:09Z
