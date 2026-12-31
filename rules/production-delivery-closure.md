---
name: "production-delivery-closure"
description: "Concurrent end-of-prompt finishing work followed by exact-tree validation, normal main publication, approved production promotion, and live smoke/E2E proof."
last_reviewed: 2026-11-24
superseded_by: null
priority: 1
pack: "core"
triggers:
  - "commit"
  - "push"
  - "production"
  - "deploy"
  - "documentation"
  - "theme.tools"
paths:
  - "*"
---

# Production Delivery Closure

**Staged work remains open.** Keep each planned item active through authorized activation, connection to its real consumer and verification of the live result. Improve the app beyond the first working path by closing material workflow gaps and testing failure and recovery. If blocked, pursue safe alternatives and finish independent work. Report the exact blocker, evidence and next action. Preserve access, rollout and safety limits.

For an authorized site, Worker or application release, complete build, commit, push, deployment, cache purge and live verification in the same turn. Review-only requests and explicit stops constrain this workflow.

- Verify the target, current release owner, recovery path and remaining authorization before changing shared state.
- Use the approved project deployment command and a scoped Cloudflare purge for affected cached assets.
- Check the live domain, `/api/health`, `/og.png`, `/favicon.svg` and `/apple-touch-icon.png` against the release contract. Verify expected content and deployed version.
- **Hydration and OpenSpec delivery.** Follow [the parallel delivery workflow](parallel-multi-swarm-orchestration.md) for material engineering work.

Serialize the integrity boundary after those lanes reconcile:

1. Regenerate governed outputs from canonical sources.
2. Revalidate the exact final tree after all documentation, extraction, and generated-output changes.
3. Commit only that tested tree and push the commit normally to `main` through repository-approved integration controls.
4. Promote that exact immutable source/artifact through the approved production rail.
5. Run production smoke and critical E2E journeys, then inspect telemetry for regressions.

Never merge an untested tree, force-push, bypass review or branch protection, or mutate production when authority, credentials, spending permission, recovery, validation, provenance, or health gates are missing. Preserve the verified checkpoint and report the exact blocker. For repositories without a deployable production surface, finish at their repository-prescribed publication and consumer-verification boundary rather than inventing a deployment.
