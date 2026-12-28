# Retire synthetic publication evidence

Commit 50815a82 disabled the bulk CLI. Its module still loads unrelated workspaces before
the guard and retains an unreachable repository deletion path. The imported builder issues
fabricated measurements, citations, approvals and published revisions from metadata.

Keep the CLI disabled and preserve the three synchronous exports recognized by Swarmlink.
Provide a read-only adapter for the owning publisher to supply a released revision and independent
approval evidence. A caller with only a repository name must stop before creating a catalog.
Correct the instructions that still request a fleet write.
