---
description: Use /rollback to restore a verified compatible Worker version and confirm recovery on the canonical production domain.
argument-hint: "[domain] (optional, defaults to the current project)"
---

# /rollback

Recover the affected service under its release lock. Keep persistent data recovery separate.

## Identify a compatible version

1. Confirm the authorized account, Worker, environment and canonical host. Coordinate with the release owner to prevent another build from replacing the recovery.
2. Use the configured deployment provider or the project’s pinned `wrangler deployments list`. Capture deployment IDs, active version IDs, traffic percentages and the failing revision.
3. Choose a known-good version ID backed by prior successful evidence. Check bindings, secrets, migrations, Durable Object compatibility and external dependencies. An earlier deployment may also be defective.
4. If compatibility is uncertain or rollback is unavailable, hold the release and evaluate a forward fix. Do not restore data implicitly.

## Restore the intended traffic

- For an authorized single-version recovery using Wrangler, check `wrangler rollback --help` for the installed version. Supply the verified configuration, environment and Worker name. Use the version ID, not a deployment ID.
- `wrangler rollback "$VERSION_ID" --message "$REASON"` records a reason. For unattended runs use `--yes` only when explicitly supported and the rollback is already authorized. Keep the reason free of secrets.
- For a split rollout, use the provider’s version allocation controls to restore the chosen distribution. Verify resulting traffic percentages and deployment ID before proceeding.

## Confirm recovery

- Purge affected cached URLs and variants. Run `/verify-production` against the restored revision and repeat the failing journey. Check service error rates and watch for a competing rollout.
- Report previous and restored versions, traffic allocation, deployment IDs, evidence and remaining impact. Release the lock after reconciliation.
- Worker rollback leaves database contents and external state unchanged. D1 Time Travel or a destructive schema change needs a separate recovery plan, verified target, recovery point, write coordination and explicit authorization.
