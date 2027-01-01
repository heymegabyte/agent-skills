# Control-plane execution contracts

`schemas/control-plane-execution.schema.json` and `bin/control-plane-contracts.ts`
define the common envelope used between Paperclip, OpenClaw, provider launchers,
source/deployment evidence, evaluations, and readiness checks.

The envelope carries correlation identity, authority decision, exact budget
reservation, trace classification, recovery state, and explicit terminal outcome.
Telemetry is allowlist-based. Raw prompts, tool arguments, responses, source
content, credentials, cookies, and authorization fields are not exportable by the
shared serializer.

## Check the fleet offline

With Node 24 and the repository dependencies installed, run the following from the checkout root.

```sh
node bin/sync-paperclip-fleet.mjs
```

Look for `status` set to `offline`. The counts describe packaged agents, runtimes and skill references. The digest identifies this local plan. The command does not contact Paperclip, start a worker or check credentials. Keep the company identifier and full plan private.

For the live roster, read the intended company in Paperclip. Follow the [project and placement guide](../paperclip-operations/references/project-repositories.md) to check the primary repository, shared checkouts and the computer assigned to each run. Separate workspaces let one agent handle concurrent assignments within its permission and run limits.

## Live changes and credentials

A live change requires the reviewed owner adapter, the intended target and a matching digest. Check the native approval and read back the resulting revision. Keep credentials with the authorized provider. Removing a literal from a script does not revoke it. Verify any rotation separately with the service owner.

## Local verification

```sh
node --test tests/control-plane-contracts.test.ts tests/fleet-sync.test.mjs
node --check bin/sync-paperclip-fleet.mjs
```

## Paperclip reconciliation

`bin/paperclip-reconciliation.ts` derives stable origin, correlation, and
idempotency identities from repository, change, environment, and evidence. The
earliest matching Paperclip issue remains canonical. Existing Paperclip lifecycle
state is authoritative; OpenSpec synchronization updates title, evidence, and
assignment without silently overwriting that status. Duplicate IDs and requested
status conflicts remain visible in the reconciliation plan.

Preview the exact sanitized plan without calling Paperclip or SSH:

```sh
node bin/openspec-paperclip-sync.ts \
  --repo /path/to/repository \
  --change change-id \
  --dry-run
```

Every accepted execution must later record an explicit terminal outcome and an
accounting state. Successful or cancelled work cannot retain pending accounting.
