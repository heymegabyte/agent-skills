## Decisions

Count all linked worktrees for the canonical repository before creating local capacity. Default to at most 12 linked worktrees unless the operator authorizes a measured alternative. Guard the pool, development allocator, and reconciliation allocator with one repository-scoped allocation lock. Use an idle existing lease first. Keep a small pool and gradually retire idle integrated checkouts.

Check Emdash and Git independently. Protect active leases, other processes, nested repositories, and unpublished or dirty work. Require proof of integration or an explicit recovery disposition before closing a checkout. Run supported retirement and verify inventory afterwards. Pool cleanup uses non-force Git removal only for clean, integrated entries marked idle.

**Architect:** Codex

**Architect Role:** assigned
