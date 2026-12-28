# Project improvement loop

Read the [operating constitution](../_shared/CONSTITUTION.md) alongside the project instructions and OpenSpec. Installation starts no jobs.

- In the agent-skills checkout, open `run-the-loop/_shared/CONSTITUTION.md`.
- In an initialized project, open `.claude/run-the-loop/CONSTITUTION.md` from the project root.

## First run

1. Identify the requested outcome, working revision, active contributors and files you may change.
2. Fill in `ARCHITECTURE.md` from this checkout. If present, read `PROJECT-PROFILE.md` for approved environments and release ownership.
3. Choose the highest-value authorized journey. Use a deterministic, isolated fixture and establish the failure first.
4. Follow the constitution’s 15-minute heartbeat during active work. Coordinate writers and verify each change independently.
5. Record proof, skipped checks and the next action in project-owned notes. Never infer prior state from another project.

## File ownership

- Shared guidance comprises `CONSTITUTION.md`, `OPERATING-PRINCIPLES.md`, `GENOME.md`, `BROWSER-OPERATING-LAYER.md`, `RUNNER-AND-CRITICS.md`, `CF-RELEASES.md` and `ULTIMATE-REQUIREMENTS.md`.
- The installer seeds this README, `ARCHITECTURE.md` and `NEXT-SESSION-BOOTSTRAP.md` once. Customize them here.
- Create `BACKLOG.md`, `LEDGER.md`, `DISCOVERIES.md`, `GOLDEN-PATHS.md` and `VISUAL-COVERAGE.md` as needed. Sync leaves project notes and active leases alone.
- Keep sensitive information outside shared documents, screenshots and handoff records.

## Updating a project

From the agent-skills root, run `node bin/sync-run-the-loop.mjs --repo <project>` to preview changes.
Inspect local edits to shared files before adding `--apply`. Use `--init <project>` for an initial installation.
An upgrade preserves prior seed text. Review older local directions against current policy before following them.
