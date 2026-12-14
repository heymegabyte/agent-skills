# Operating principles

## Authority and scope

- Follow the current request, repository instructions, project policy and `CONSTITUTION.md`. Verify the active checkout and scope of authorization.
- Use one change owner from design to verification. Parallelize independent changes, use isolated worktrees and give reviewers read-only access.
- Follow the active project’s approved release path. Neither installation nor a reversible action grants permission to change production.
- Keep GitHub Actions disabled by default. Use local verification and approved execution environments.

## Engineering and experience

- Start with a failing test for the intended outcome. Trace the real entry point, runtime state and persistence boundary.
- Prefer ProjectSites.dev and Cloudflare-native capabilities where applicable. Share reusable UI and utilities through `@theme.tools`.
- Use React 19, Vite and `@theme.tools/ui` for new UI. Keep a clear primary action, brand tokens and useful feedback for each relevant state.
- Meet WCAG 2.2 AA. Check keyboard operation, focus, labels, zoom, contrast and reduced motion alongside automated checks.
- Measure real interaction latency, visual stability and loading. Compare with the same viewport, data, browser and network conditions.
- Validate external inputs and model outputs at runtime. Use Zod at TypeScript boundaries and RFC 9457 problem details for HTTP APIs.
- Protect tenant ownership on every operation. Keep secrets, sensitive payloads and raw credentials out of logs and instructions.
- Start new features with `enabled=0`, `rollout=0` and `stage=experimental`. Test the server and UI with flags off and on.
- Keep shared primitives and contracts canonical. Remove superseded paths only after verifying consumers and migration coverage.

## Journey and evidence

- Use `BROWSER-OPERATING-LAYER.md` for homepage-start flows. Verify real interactions at the six project breakpoints and in relevant browsers.
- Check persistence after reload and reconcile the visible state with authorized underlying records. Test failures, recovery, empty states and disabled controls.
- Record console, network and accessibility failures. Distinguish local, hosted and production evidence. A skipped check remains unverified.
- Use `RUNNER-AND-CRITICS.md` for independent review. Never infer backend behavior from a screenshot.
- Correct the cause, replay the failed path and run regression checks. Record the observation and remaining limitations.

## Lease and worker recovery

- Use the project’s lease mechanism before concurrent writes or releases. Check the owner and expiry. Coalesce work when another active run holds it.
- Renew the lease inline during active work and release it on exit only when ownership still matches.
- A timeout, quiet file or stale note alone cannot prove a worker stopped. Poll its actual handle and check for unpublished changes.
- Before reassignment, verify the previous worker has stopped and preserve its commits, edits, evidence and next action.
- If the coordinator loses context, checkpoint the active work, owner, affected paths, revision and gates in project-owned notes.
- Retire only inactive task-owned resources after verifying integration or a recoverable snapshot.

## Data and releases

1. Identify the correct tenant, database, release target and configuration from the project. Use an isolated synthetic tenant for tests.
2. Allocate migration identifiers centrally. Check for duplicate numbers and reconcile migration history before applying changes.
3. Verify the migration and recovery plan on representative test data. Stop affected actions when the target or history is ambiguous.
4. Run the project gates locally. Review the exact diff, preserve unrelated edits and commit and push the verified work under current policy.
5. Use a single authorized release owner. Verify the target, publish the intended revision, purge applicable caches and inspect the live result.
6. Compare the running release with the expected revision and repeat the real journey and negative control. Record the result and rollback path.
7. Update decisions, docs, backlog and ledger in their owning files. Close only when the requested outcome has fresh evidence.
