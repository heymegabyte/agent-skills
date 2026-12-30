# Trace Paperclip tasks to OpenSpec

Every Paperclip issue must have one or more verified OpenSpec task markers in its **own description** before creation, assignment, dispatch, implementation or closure. This applies to child issues, imported work, operations, recurring templates and each execution. A parent, title, comment, issue URL or project goal alone cannot supply the link.

Use one bare line per item, with no indentation or Markdown code formatting. For example, a delivery issue in the demo repository could include both of these lines.

```text
[openspec:demo:deliver#1.1]
[openspec:demo:deliver#1.2]
```

Match each marker to a unique checkbox in the trusted project's `openspec/changes/deliver/tasks.md`. Keep the repository slug, change ID and task number stable. Include a direct link to that file in the issue and record the Paperclip identifier in the authorized private delivery record. Keep private board identifiers out of public repositories.

```markdown
- [ ] 1.1 Prepare the staged rollout.
- [ ] 1.2 Verify the deployed revision.
```

If there is no matching item, first create or amend the correct scoped change within authorization. Hold work until an owner resolves any ambiguity. Do not invent a marker or infer one from title similarity. Preserve the origin key and link the same scope when retrying. Each change keeps one owner even if multiple issues track it. An item reference never confers approval or proves delivery.

## New issues

Use the existing registration preview from this checkout with Node 24.

```sh
node bin/openspec-paperclip-sync.ts --repo /work/demo --change deliver --dry-run
```

Registration requires the repository's existing project mapping and proposal, design and task files. The change-level issue receives one marker per checkbox plus the existing deep links. Old unnumbered checkboxes get a stable `t-` ID derived from their text. Duplicate IDs fail validation. Give new checkboxes explicit numbers. Keep only the applicable markers on narrower issues. The `[openspec:demo:deliver]` grouping key in the title still supports registration deduplication.

For direct API, UI, MCP and routine writers, validate proposed descriptions before submission. Use the exported `validateDescription(description, repositories)` in `bin/paperclip-items.mjs` and require a positive `count`. Alternatively run the offline gate below with the proposed issues, supplying unique temporary IDs for new issues. Check the persisted description again after submission, on pickup and before closure. Outside writers require this hook or an equivalent check in their own environment. An audit alone cannot block their writes.

## Private scope and audit

Keep configuration and output outside the repository. Each private config covers one verified company. Map project IDs to approved repository slugs and absolute, current checkout paths. Check that the checkout revision matches the one under review. Never take paths or credentials from issue text.

```json
{
  "companyId": "company-a",
  "projects": {
    "project-a": { "demo": "/work/demo" }
  }
}
```

For offline input, supply a JSON array of objects with `id`, `companyId`, `projectId` and `description`. Only terminal records with a matching `status` may resolve to a unique dated archive. Missing or ambiguous checklists, a partial list or an empty inventory cannot produce a successful audit.

```sh
node bin/paperclip-links.mjs --config /private/scope.json --issues /private/candidates.json
node bin/paperclip-links.mjs --config /private/scope.json
```

The second command uses the approved HTTPS `PAPERCLIP_API_URL`, `PAPERCLIP_API_KEY` and, when present, `PAPERCLIP_RUN_ID`. Use the authorized Access path. The [Paperclip issue routes](https://github.com/paperclipai/paperclip/blob/master/server/src/routes/issues.ts) expose company issue lists and issue detail. The audit requests both routine executions and agent-created tasks. It requires the server’s `X-Paperclip-Has-More` and, on additional pages, `X-Paperclip-Next-Offset` headers. A deployment or identity lacking this pagination contract fails closed. Confirm company-wide read scope, reconcile totals with the board and repeat for each authorized company. Offline results cover only the supplied rows.

Exit 0 means every observed row resolved. Exit 1 means an empty list or at least one unresolved issue, including a proposed repair. Exit 2 means invalid input, incomplete evidence or an unconfirmed operation. Keep reports private. They contain IDs and outcomes without issue text.

## Reviewed backfill

Read the issue, match it to substantively correct work and review its current project and `updatedAt`. Add a `repairs` property to the private config with an explicit mapping per missing issue. Use the exact stored timestamp and ID.

```json
{
  "issue-a": {
    "projectId": "project-a",
    "updatedAt": "2026-10-01T00:00:00Z",
    "refs": ["[openspec:demo:deliver#1.1]"]
  }
}
```

Run the live audit without `--apply` first. Review each `would-link` result and resolve invalid, conflicting or active records with their owner. Use an authorized exclusive editing window and retain a private copy of original descriptions. A concurrent writer could still change a record between the fresh GET and PATCH. Backfill touches only the description, preserves existing text, skips already applied links and stops on an uncertain write. Paperclip may independently generate audit events or notifications.

```sh
node bin/paperclip-links.mjs --config /private/reviewed.json --apply
node bin/paperclip-links.mjs --config /private/scope.json
```

Reconcile affected IDs before any retry. If a correction is needed, compare current text with the confirmed write and restore only your own change after checking for subsequent edits. Keep unresolved work on hold. After rollout, run the read-only audit after imports and changes, and before allowing the next dispatch.
