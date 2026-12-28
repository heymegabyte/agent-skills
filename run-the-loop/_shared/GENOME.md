# Project knowledge index

This shared index describes how to reconstruct a project. Store project facts in project-owned files so a sync preserves them.

## Read in this order

1. Read the active request, repository instructions, `CONSTITUTION.md` and `README.md`.
2. Locate the relevant OpenSpec, `ARCHITECTURE.md` and optional `PROJECT-PROFILE.md`. Check actual files and the active revision.
3. Find the latest verified result in `LEDGER.md` if present. Recheck runtime claims against the current release.
4. Choose the next authorized outcome using the request, `BACKLOG.md` and current evidence. Preserve other contributors’ work.

## What the project should record

- Product and experience. Identify users, core journeys, interaction patterns, brand decisions and accessibility commitments.
- Architecture and data. Trace a user action through the entry point, shared packages, API, storage and observable result.
- AI, browser and integrations. Identify approved tools, model constraints, boundaries, costs, supported fallback and owner.
- Operations. Link build, test, deploy, rollback, monitoring and incident procedures. Never embed credentials.
- Evidence. Record the release revision, journey, state, expected result, actual observation, negative control and outstanding gap.
- Decisions and roadmap. Link the rationale, owner, superseded choices, migration status and next check.

## Clean-context exercise

Give a fresh reviewer the repository, this index and the task. Ask them to locate the main workflow, explain the deployment boundary and run a safe verification.
Compare the outcome with the expected result. Correct missing or stale pointers in their owning project files.
