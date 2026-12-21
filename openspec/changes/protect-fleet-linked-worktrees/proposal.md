# Preserve registered Git worktrees during fleet switches

**Architect:** Codex
**Architect Role:** assigned

A clean primary checkout can still own other worktrees. The Ubuntu inventory recorded 30 worktrees. Moving the common Git directory can invalidate their administrative paths. This is a high-priority extension of protect-fleet-sync-destination-work at the exchange boundary. Refuse ambiguous or nonempty registrations in either participant on activation and rollback. Keep existing dirty and revision checks, CLI and receipt semantics. No live operation, worktree repair, pruning, provider or discovery changes.
