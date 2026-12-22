---
name: "emdash-fleet"
priority: 2
pack: "core"
triggers:
  - "emdash"
  - "fleetview"
  - "fleet"
  - "worktree"
  - "parallel agents"
  - "run_in_background"
  - "isolation worktree"
last_reviewed: 2026-12-21
superseded_by: null
---

# Emdash Fleet

Coordinate parallel changes under [[parallel-multi-swarm-orchestration]]. Preserve the active client's permissions, release authority and project instructions.

## Launch and permissions

- Confirm the repository, source revision, active session, effective account and allowed tools. Verify settings in the running client.
- Use scoped permissions for unattended work. A denied action remains denied across shell, API, MCP and delegated execution.
- If a permission service is unavailable, preserve the blocked operation, continue independently authorized work and retry only when safe.
- Follow [[loop-driven-development]] for local limits and checkpoints. Keep recurring monitoring separate from implementation.

## Worktree isolation

- Count worktrees by canonical repository before allocation, every 15 minutes during work and at closeout. Honor the configured limit and idle allowance.
- Check `git worktree list --porcelain` and status for each candidate. Confirm active owners and recoverability before reuse.
- Use an isolated worktree for each concurrent writer. Share read-only snapshots only when the inputs remain stable. Protect ports, databases and other shared resources separately.
- Keep local paths relative to the owning checkout. Check hooks and environment in each worktree. Preserve unpublished commits and untracked files.
- Close app-managed workspaces through Emdash after the owning session ends and integration or a recoverable snapshot is verified.

## Context and routing

- Load the relevant project instructions and minimal skill set. Use [[parallel-subagent-economy]] to size batches and reconcile results.
- Follow [[agent-provider-policy]] and [[opus-quota-fallback]]. Keep visual QA on an approved vision-capable Gemini, Codex or Claude session.
- Check actual tool and model availability. A local alias or configured fallback cannot establish active provider access.

## Delivery and recovery

- Use project-selected Cloudflare services and shared libraries. Confirm target account, bindings, data migration safety and recovery before release.
- Owners verify their changes. One integrator reconciles the final tree, runs configured checks and verifies the tested revision before publishing.
- Serialize production promotion under the project's release lease. Verify live version, required user journeys and health after deployment.
- Treat Worker rollback and data recovery as separate operations. Check schema compatibility and intervening writes before restoring data.
- Record the final revision, evidence, unresolved work and resource cleanup. See [[verification-loop]] and [[main-only-branch]].
