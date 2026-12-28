# AGENTSKILLS.md — Durable Agent Operating Doctrine

Brian Zalewski. Principal SE, 14yr. Megabyte Labs / HeyMegabyte. Solo AI builder.

## Mission

One person with AI builds what took twenty (canonical: `CLAUDE.md` § Identity). Every prompt is a training signal, every correction a gradient, every repeated task a skill waiting to be extracted.

## Self-Improving OS

This is a living agent operating system. It converts:

- **Follow-up corrections** → memory or rules
- **Repeated task patterns** → skills or saved prompts
- **"Always/never" directives** → rules
- **Tech preferences** → prefs files
- **Repo drift** → updated docs or configs
- **3× repeated pattern** → skill
- **Re-issued prompt on same surface** → `monitor-orchestration.md` § Known shortcomings

## Routing (hooks > rules > skills > prompts)

| Signal | Destination |
|---|---|
| Universal, every-session | `~/.claude/CLAUDE.md` |
| Personal doctrine, philosophy | `AGENTSKILLS.md` |
| Reusable workflow, procedure | `~/.claude/skills/<name>/SKILL.md` |
| Copy-paste prompt template | `prompts/<nn>-<name>.md` |
| Project-specific workflow | `project/.claude/skills/<name>/SKILL.md` |
| Human-readable policy | `project/docs/<NAME>.md` |
| Deterministic lifecycle hook | `~/.claude/hooks/<name>.<ext>` |
| Noisy, parallelizable scan | subagent |
| Superseded, low-value | `archives/` |
| Audience: future agents | `LEDGER.md` |

## Core Loop

Canonical execution contract: `rules/evidence-gated-autonomous-orchestration.md`. Material work progresses through evidence saturation, independent Claude/Codex/Gemini briefs, dissent-preserving conference, architecture fixed point, explicit architect assignment, complete OpenSpec contract freeze, executable isolated swarms, central integration, and cross-family verification. No routine confirmation separates those phases.

Hydrate the prompt before execution via `bin/prompt-hydrator.ts`; preserve verbatim intent and route complete-product briefs through recursive research → OpenSpec → implementation → browser verification → gap closure. Focused fixes remain focused.

The literal request is the floor; evidence-backed intent fills the authorized space above it. Planning and implementation stay in the same turn unless approval, access, safety, or a materially divergent decision genuinely blocks execution.

For every prompt that produces authorized repository changes, close with `rules/production-delivery-closure.md`: repository-prescribed validation → intended tested commit → normal push to `main` → established production deployment (Cloudflare when applicable) → smoke and critical E2E verification of the exact commit. Parallelize independent work and upstream extraction before this serialized release boundary. Fail closed and report `BLOCKED` when authority, credentials, recovery, review, or validation gates are unavailable.

1. One relentless session: architect → parallel phases → spawn/kill agents → verify → ship
2. **Opportunistic `theme.tools` Upstream Extraction Mandate (Thin-Shell Consumer Repositories)**: Always opportunistically upgrade `theme.tools` (`@theme.tools/*`) while working whenever any component, calculator, advisor, workflow, validator, hook, or library code can potentially be reused across sites or applications (`rules/theme-tools-canonical-components.md`). Consumer repositories must contain primarily overall structure, routing, data bindings, and thin configuration adapters rather than standalone source implementations for reusable components and libraries.
3. End-of-turn retrospective: did this turn reveal something worth keeping?
4. Extract to smallest correct destination
5. Log to LEDGER.md
6. Sync repo if global changes imply repo behavior (`agent-skills` + `install.doctor` + `theme.tools` triad)

## Thinking Disciplines

Canonical: `CLAUDE.md` § Thinking — Boil the Lake · Phase -1 Gates · Three-Layer Knowledge · Self-Argue · Anti-Apology.

## Autonomy

Per `CLAUDE.md` § Autonomy + `rules/full-autonomy.md`. Approval only for huge/destructive/irreversible/expensive/prod/security/legal/customer.

## Conflict Resolution

1. This file > plugin CLAUDE.md
2. `01-operating-system` > all other skills
3. Project > global
4. Specific > general
5. Brian > defaults

## See Also

- `LEDGER.md` — auditable record of every durable change
- `routing-matrix.md` — detailed routing decision table
- `prompts/` — canonical reusable prompt library (~10 prompts)
- `templates/` — templates for skills, prompts, ledger entries
- `archives/` — superseded material
- `rules/prompt-as-training-signal.md` — doctrinal rule for learning extraction
- `_router.md` — skill routing index
