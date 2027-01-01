# Prepare project repositories before the first prompt

## Verify the project

- Match the active company, project, existing permissions and one primary workspace by ID. Exclude paused, archived, plugin-managed and synthetic projects. Keep each company's grants separate.
- For each active Git project, retain its product source and include each reviewed repository once. Count the primary if it fills a shared role. Verify any additional source against the assignment.
  - `heymegabyte/theme.tools#main` supplies shared product code.
  - `heymegabyte/install.doctor#master` supplies host setup.
  - `heymegabyte/agent-skills#main` supplies portable instructions.
- Verify origins, default branches and read access. Hold duplicate, conflicting or inaccessible sources. Never transfer a repository or infer write authority. See [Portfolio ownership](../../rules/portfolio-controller-default.md).

## Choose one checkout path

- **Native Paperclip.** Before assignment, preview the difference with [the project reconciler](https://github.com/heymegabyte/swarml.ink/blob/main/scripts/project-companions.ts). With authority, append only missing Git sources using `isPrimary: false` and no `cwd`. A configured local folder can copy unpublished edits.
- Read back each write and verify the same primary, existing workspace IDs, company and exact sources. After an uncertain response, read again before retrying. Require an empty difference on replay.
- Inspect the [workspace hints](https://github.com/paperclipai/paperclip/blob/v2026.1207.0/doc/workspace-repositories.md#project-repository-checkouts) for the selected root and secondary checkouts. Preserve task edits on resume.
- **Headless Docker.** Use the [worker checkout bindings](https://github.com/heymegabyte/swarml.ink/tree/main/docker/agent#checkout-bindings) in a fresh workspace. Scope private read grants per repository and attempt. Keep them out of prompts. Never layer a second clone over a native checkout.
- Verify each actual path, Git origin and revision against the assignment before the agent starts. Stop on a mismatch, missing source or failed checkout. A companion edit needs its own assignment and authorized publisher.

## Place the run

- An agent has a company identity and role. Daytona supplies a sandbox for a run. One agent can serve several projects concurrently within its [`maxConcurrentRuns` limit](https://github.com/paperclipai/paperclip/blob/v2026.1207.0/server/src/services/heartbeat/timer-policy.ts) and available capacity.
- Verify the existing lease before dispatch. Give concurrent writers separate task checkouts and sessions. Serialize conflicting writes, including changes to a shared library.
- Prefer Legion for regular work. Keep CEOs and local-only duties on approved hosts. Check recent starts, scheduled duties and workspace privacy before routing infrequent specialists to [Daytona delegation](daytona.md).
- Require a qualified image, enforced admission and a funded reservation before cloud work. Hold on unresolved costs or missing approvals. Preserve assignments and do not wake agents to test placement.
