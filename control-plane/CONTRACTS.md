# Control-plane execution contracts

`schemas/control-plane-execution.schema.json` and `bin/control-plane-contracts.ts`
define the common envelope used between Paperclip, OpenClaw, provider launchers,
source/deployment evidence, evaluations, and readiness checks.

The envelope carries correlation identity, authority decision, exact budget
reservation, trace classification, recovery state, and explicit terminal outcome.
Telemetry is allowlist-based. Raw prompts, tool arguments, responses, source
content, credentials, cookies, and authorization fields are not exportable by the
shared serializer.

## Credential boundary

Fleet synchronization never embeds an OpenClaw credential in source. At mutation
time, `bin/sync-paperclip-fleet.mjs` resolves `OPENCLAW_AUTH_TOKEN` from the child
process environment or the approved `get-secret` helper. It does not log the value.
Missing credentials stop mutation before database or workspace changes.

Check configuration without reading a secret value or mutating runtime state:

```sh
node bin/sync-paperclip-fleet.mjs --check-config
```

The JSON result reports only whether the approved boundary can resolve the name.
`false` means BLOCKED for live fleet synchronization; it is not evidence that the
runtime token itself is invalid.

## Local verification

These commands are non-mutating:

```sh
node --test tests/control-plane-contracts.test.ts
node --check bin/sync-paperclip-fleet.mjs
node bin/sync-paperclip-fleet.mjs --check-config
```

Never add a plaintext fallback. Credential rotation is a separate live authority
operation and is not implied by removal of an exposed source literal.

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
