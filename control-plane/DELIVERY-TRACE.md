# OpenSpec delivery trace operations

The machine-readable `delivery-trace.json` is the delivery ledger. Proposal, design, specification, and task Markdown remain human-readable OpenSpec artifacts. Checkboxes reflect planning state only. Never maintain a second manual trace table.

## Stable identifiers

- `REQ-*` identifies one observable behavior and survives task replanning.
- `SCN-*` identifies a WHEN/THEN scenario owned by a requirement.
- `TASK-*` identifies one owned execution unit with dependencies, paths, packages, acceptance criteria, and expected evidence.
- `TRACE:<requirement>:<task>` identifies the requirement-to-task record.
- `VERIFY:*`, `EVIDENCE:*`, `BLOCKER:*`, `CONSUMER:*`, and deployment identifiers bind observed evidence to the record.
- `MCP:*` identifies one selected MCP. `MCP-SELECTION-*` is selection-pending scope and MUST NOT be presented as a selected or executable MCP record.

Do not recycle identifiers for a different behavior. Renames preserve the identifier. Splits create new identifiers and retain an explicit dependency or supersession edge.

## Artifact lifecycle

1. **Hydrate and compile:** compile hydrated scope into distinct `proposal.md`, `design.md`, `specs/<change>/spec.md`, `tasks.md`, and a proposed ledger. Proposed records intentionally contain `unverified` and `pending` edges.
2. **Implement and reconcile:** append observed code paths, verification receipts, tested/integrated commit, remote-main result, and applicable release, consumer, and production evidence. Reconciliation computes missing edges; it never trusts a checked box.
3. **Update:** edit the hydrated scope or canonical OpenSpec input, preserve stable IDs, then regenerate. Do not hand-edit derived trace tables.
4. **Sync:** after behavior is integrated, sync delta specifications to main specs and retain the ledger evidence bound to the exact commit.
5. **Archive:** archive only after every required edge is complete, or after an external blocker is recorded with owner, evidence, and exact next action. Archiving never upgrades `pending`, `unverified`, controlled, or local evidence into remote/live proof.

## Historical workflow replay

Run `npm run check:release-probe` from a full Git checkout. Set `THEME_TOOLS_CHECKOUT` to the matching full repository to include the two external task trees.

The operational workflow compiler verifies its checklist, specifications and referenced evidence against archive revision `d999861800c6cf5efb71314b460c9655b30a93ea`. It uses the same bytes in the active and archived layouts. If a file differs, preserve local edits and compare it with the recorded blob in a separate checkout. Keep subsequent observations in a separate report.

Reproducing the 56 historical records does not rerun their CI jobs. Reconcile the ledger to see outstanding checks. Files added after integration remain later evidence.

## Executable examples

Run the snippets in order in the same Bash session at the repository root with Node 24 and installed dependencies. Use a fresh scratch directory each time. Reusing an independent regular output file replaces its contents.

- Supply each flag once with a nonblank value. Use a command's documented options only.
- Query accepts optional `--task`, `--requirement` and `--output`. Omit `--output` or use `--output -` for query or reconciliation JSON on standard output.
- Keep inputs separate from all outputs. The CLI rejects input aliases, linked output files and linked subdirectories inside a compiled bundle.
- Use a private, stable workspace. Compilation stages all files before replacing them individually, with the ledger last. If interrupted during publication, regenerate the bundle in a fresh directory.

```bash
trace_tmp="$(mktemp -d)" || exit 1
node --experimental-strip-types bin/openspec-delivery-trace.ts compile \
  --scope fixtures/delivery-trace/hydrated-scope.json \
  --schema schemas/delivery-trace.schema.json \
  --output "$trace_tmp"
```

Validate before querying. The query filters records without validating the ledger. These examples inspect a separate complete fixture.

```bash
node --experimental-strip-types bin/openspec-delivery-trace.ts validate \
  --ledger fixtures/delivery-trace/complete.json \
  --schema schemas/delivery-trace.schema.json

node --experimental-strip-types bin/openspec-delivery-trace.ts query \
  --ledger fixtures/delivery-trace/complete.json \
  --requirement REQ-001
```

For a required release, report one published package from the task's declared packages. A legacy `repository-local` scope still needs a concrete published name. Resolve the generated pending consumer to the actual recipient and supply its lockfile path before claiming adoption. Retain each known consumer ID on later updates, including consumers still waiting for the release.

Reconcile the compiled fixture with a JSON array of task evidence. Keep the new receipt separate from the input ledger.

```bash
node --experimental-strip-types bin/openspec-delivery-trace.ts reconcile \
  --ledger "$trace_tmp/delivery-trace.json" \
  --evidence fixtures/delivery-trace/task-evidence.json \
  --schema schemas/delivery-trace.schema.json \
  --output "$trace_tmp/reconciliation-receipt.json"
```

Check the receipt after a successful command. A valid reconciliation can still have `complete: false`. Inspect each incomplete record in `completion` and preserve its `missingEdges`. Fixture success establishes only fixture behavior.

For a matching remote commit, `fail`, `pending` and `unverified` leave a missing `ci` edge. Record `pass` after applicable checks succeed. Use `not-applicable` only when no checks apply. Reconciliation reads supplied evidence offline. Refresh the observation for the same commit and reconcile again after CI finishes.

```bash
node -e 'const r = require(process.argv[1])
  if (r.valid !== true || r.complete !== true) process.exitCode = 1' \
  "$trace_tmp/reconciliation-receipt.json"
```

## Strict MCP inventory authoring

- Keep selection-pending scope in the planning document. Select one record per `MCP:*` ID and preserve versioned metadata and provenance.
- Declare transport, installation, authentication, updates and separate listing, connection and execution states. Explain each unresolved field and how to resolve it.
- Separate shared and unique requirements. Link every requirement to a task. Keep task IDs and verification IDs unique within each record.
- For `execution: verified`, require known transport, verified installation, authentication and connection, and a passing latest live observation.
- Compare live timestamps by instant. A failure or unverified result tied for latest prevents verification. Controlled tests establish fixture behavior only.
- The CLI requires an explicit `schemaVersion` of 1 and rejects extra fields. The programmatic compiler can supply the version on a draft. Validation checks the evidence supplied without contacting an MCP server.

Run the offline inventory example with the bundled schema.

```bash
node --experimental-strip-types bin/openspec-delivery-trace.ts validate-mcp \
  --inventory fixtures/mcp-catalog/inventory-positive.json \
  --schema schemas/mcp-inventory.schema.json
```

Focused documentation examples are exercised by `tests/delivery-trace-docs.test.ts`.
