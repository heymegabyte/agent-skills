# Connect and roll out Paperclip

The examples below follow [v2026.1221.0](https://github.com/paperclipai/paperclip/releases/tag/v2026.1221.0). Treat the version at `swarml.ink` as unknown until verified. Consult the deployed Assistant MCP catalog or authorized [REST schema](https://docs.paperclip.ing/reference/api/overview/) at `GET /api/openapi.json`. The two surfaces have different capabilities.

## From a portal into Paperclip

1. In the intended company, open **Plugins → Add → Assistant connection**. Check the canonical resource in **Set up manually**. For the supplied domain the expected HTTP endpoint is `https://swarml.ink/mcp/paperclip`. If the setup page is missing, sends you to sign-in or reports a different host, verify version, origin and client reachability. A login page returned as HTML is not an MCP response.
2. Use the portal's own remote MCP connection settings if available. Approve the correct client and one organization through Paperclip OAuth. Request `paperclip:read` first. Add `paperclip:configure` for allowed skill, project and agent configuration or `paperclip:write` for tasks and deliverables. Request `offline_access` only for approved persistence. Review consent carefully because the UI can group write and configuration grants. Keep tokens in the client credential store. Leave review decisions with Paperclip.
3. Inspect `tools/list`. Call `paperclip_connection` first and check the returned person, `companyId` and scopes. Use `paperclip_search_tasks` then `paperclip_read_task` with a known, permitted task. Compare with the UI. For configuration use `paperclip_list_skills`, `paperclip_get_skill`, `paperclip_read_skill_file` and the returned schemas. A broker or older instance can have a smaller catalog. `paperclip_search_api` and `paperclip_call_api` cover a bounded catalog.
4. Use a new UUID `requestId` per intended MCP mutation. Retry only an identical request with its original ID after checking state. For an unknown result, check task, activity or revision before deciding. Read back after success. Assignments and feedback can launch paid runs.
5. If the web client cannot attach this resource, use its approved project instructions and the signed-in Paperclip UI for the handoff. Local CLI configuration only affects its own client. Never copy browser cookies or substitute a board token for a heartbeat.

[Assistant connection setup](https://docs.paperclip.ing/experimental/assistant-connections/) · [Assistant protocol, scopes, tools, receipts and events](https://docs.paperclip.ing/reference/api/assistant-mcp/)

## From a Paperclip agent to apps

Prefer a connector in **Plugins** so the run inherits agent grants and per-action review. A host-installed MCP may be hidden by Runner isolation or Claude's strict MCP configuration. A runtime-only MCP may bypass connector governance. Do not mirror blocked calls through it.

| Work | Configure and verify |
|---|---|
| Primary Cloudflare route | For the Cloudflare API use the catalog's Cloudflare connection when it matches the approved server. For a separate Cloudflare-hosted gateway, use its actual approved endpoint under **Plugins → Add → MCP server URL**. Grant only the intended agent and account. Compare a permitted zone or resource read with the dashboard. A generic execution tool can write even when its name sounds neutral. |
| Composio through LiteLLM | For an approved interactive operator only, use the approved LiteLLM MCP endpoint under **Plugins → Add → MCP server URL**. Verify the displayed host, end-to-end auth method, upstream Composio user and allowed toolkit. Provide scoped OAuth or key material only through credential fields. Use **Check link**, inspect discovered actions and compare one benign app read with the app. The direct catalog's Composio Connect sign-in is a different route. Do not add a direct duplicate or share this operator connection with unattended workers. |
| Native app | Prefer a catalog integration for a concrete advantage such as narrower grants, direct review or richer resource types. Compare the same read under the intended identity, then choose one write route. A GitHub code review bot, Slack chat channel and Slack app tools serve different purposes. |
| Orca | Use an available, approved Orca interface for bounded work. If no compatible remote MCP exists, keep coordination in Paperclip. Do not invent an Orca URL, assume a server-local CLI is reachable from a portal, or loop Paperclip back into itself. |

On new connections active tools may start **Allowed**. Select a limited audience during setup. Before a first run, classify actual actions on **Permissions**. Allow narrow reads, use **Ask first** for consequential writes and broad execution, and disable unneeded destructive, provisioning and account-management actions. A grant for a Composio multi-tool or Cloudflare executor can cover many nested operations. Constrain the upstream identity, permitted actions and resource scope too. Recheck after **Refresh actions**. Inspect **Review** and provider activity to confirm the route.

Use `connections_search` and `connection_request` when a managed run offers them. For a saved connection, request only the indexed tool names on the correct connection for that agent. Stop at an access refusal. An access grant and approval to execute a write are distinct events.

[Custom MCP](https://docs.paperclip.ing/connectors/custom-mcp-servers/) · [Action permissions](https://docs.paperclip.ing/connectors/action-permissions/) · [Cloudflare](https://docs.paperclip.ing/connectors/cloudflare/) · [Composio](https://docs.paperclip.ing/connectors/composio/) · [Adapter MCP caveats](https://docs.paperclip.ing/how-to/add-mcp-server-to-agent/) · [Troubleshooting](https://docs.paperclip.ing/connectors/verify-and-troubleshoot/)

## Sync the full reviewed skill set

**Inventory.** Verify the company and target agents. Record each target's adapter, skill snapshot, pins and warnings privately. Keep the bundled `paperclip` skill in the desired set. Use `paperclip-create-agent` for authorized hires and `paperclip-converting-plans-to-tasks` for approved plans when available. Leave bundled files intact.

**Choose one source.** In **Skills → Sources** use a reviewed GitHub repository and branch if already available. Preview the discovered commit, file inventory, warnings, executable content and every selected `skills/<name>/SKILL.md`. For a repository with generated copies choose just the canonical folders. The API's `packageMode: "skills"` imports each self-contained folder, while `"repository"` can include unrelated files. Inspect the actual snapshot. Use automatic updates and import of newly added skills only on a source whose incoming changes are reviewed. Importing new skills changes the library. Existing agent assignments still require reconciliation.

REST source operations under `/api/companies/{companyId}/skill-sources`:

| Operation | Input and expected result |
|---|---|
| `POST /discover` | `repositoryUrl`, `trackingRef`, `packageMode` and the approved connection if needed. Save `commitSha` and verified candidate paths. |
| `POST` to the collection | Include discovery fields, scanned `commitSha` and `selectedPaths`. Review import results. On duplicate source, inspect the existing selection. |
| `PATCH /{sourceId}` | Supply current `revision` and the full preserved selection plus approved additions. On conflict, reread and reconcile. |
| `PATCH /{sourceId}/settings` | Use fresh `revision` and the approved `automaticUpdates`, `importNewSkills` and tracking settings. Verify refresh state and resulting skill versions. |

For a private checkout already visible to the **Paperclip server**, use `POST /api/companies/{companyId}/skills/import` with `source` set to the reviewed skill directory inside an approved workspace. A local Cloud path is not automatically a server path. Alternatively, use a scoped `skills/scan-projects` request and resolve conflicts. For managed editable copies, use the available skill-file tools and fresh `currentVersionId` for each write. REST file PATCH accepts `expectedVersionId` and a unique `idempotencyKey`. Re-read after every change. Inspect each referenced file before assigning.

**Attach.** Inspect `GET /api/companies/{companyId}/skills` and `GET /api/agents/{agentId}/skills`. Resolve exact keys or IDs, skip existing assignments including pins, and use **Agent → Skills** or the additive sync route. On the validated release, `POST /api/agents/{agentId}/skills/sync` accepts the following shape, with values replaced by actual missing keys.

```json
{"mode":"add","desiredSkills":["paperclip","paperclip-coordination"]}
```

An older example in the [skills reference](https://docs.paperclip.ing/reference/skills/) omits `mode` and describes full replacement. The [agents reference](https://docs.paperclip.ing/reference/api/agents/), [release validator](https://github.com/paperclipai/paperclip/blob/v2026.1221.0/packages/shared/src/validators/adapter-skills.ts) and [release route](https://github.com/paperclipai/paperclip/blob/v2026.1221.0/server/src/routes/agents.ts) require an explicit mode. Verify additive behavior on the deployed version before any write. Older servers may ignore the field and replace all assignments. If uncertain, use individual toggles in the UI. For authorized new hires include `desiredSkills` at creation without a sync mode.

**Plan offline.** The optional [planner](../scripts/plan_sync.py) accepts the raw company skills array and an agent snapshot from the two GET requests above. Use private files outside the repository and verify the snapshot belongs to the intended agent in that company. The snapshot can omit agent identity. Review the deployed schema before setting `--confirmed-add`. Repeat `--skill` for each reviewed library UUID, including the built-in skill. Run from this skill directory with Python 3.9 or later.

```sh
python3 -B scripts/plan_sync.py --company "$COMPANY_ID" \
  --library "$PRIVATE_LIBRARY_JSON" --snapshot "$PRIVATE_SNAPSHOT_JSON" \
  --skill "$BUILTIN_SKILL_ID" --skill "$OPERATIONS_SKILL_ID" --confirmed-add
```

The planner prints a candidate body containing only the missing IDs. It sends no requests. An already desired set produces no body. Warnings, unsupported modes and mismatches require review. Verify the current state again before using any generated delta, especially if another operator may have changed a pin. Regression tests are available only in the source repository. Run `python3 -B scripts/test_plan_sync.py` from this skill's source directory.

**Prove delivery.** Test one agent per adapter before expanding. Inspect the resulting snapshot for `supported`, `mode`, `entries`, pins and warnings. Start an authorized, low-cost fresh run and ask it to identify the first check in `references/controls.md` with no external actions. Persistent and ephemeral adapters have different file lifetimes. If unsupported, install on the approved remote runtime or use a supplied reference and report the gap. Runner's `search_skills` and `load_skill` can retrieve library material on demand when available. Preserve the retrieved version while reading supporting files.

| Adapter | Check in the effective runtime |
|---|---|
| [Claude Code](https://docs.paperclip.ing/reference/adapters/claude-code/) | Verify the temporary skills directory passed with `--add-dir` on the applicable CLI path. |
| [Codex](https://docs.paperclip.ing/reference/adapters/codex/) | Check discovery in the agent's effective `CODEX_HOME/skills`. |
| [Gemini CLI](https://docs.paperclip.ing/reference/adapters/gemini-cli/) | Check the managed `~/.gemini/skills` links and any same-name user skill. |

These adapter checks do not establish that the corresponding web applications loaded skills. Validate each web portal independently from a fresh session.

**Rollback.** Compare saved and current selections. If authorized, remove only additions made by this rollout that remain unchanged, restore a previous reviewed source revision where needed and repeat discovery. Preserve concurrent edits and unrelated pins. For agent configuration changes use `expectedConfigurationRevision` where supported and check configuration history. Back up managed instruction files separately before changing them. Redacted values can make a configuration rollback incomplete.

[Release company skill workflow](https://github.com/paperclipai/paperclip/blob/v2026.1221.0/skills/paperclip/references/company-skills.md) · [Skill management guide](https://docs.paperclip.ing/guides/org/skills/) · [Permissions](https://docs.paperclip.ing/administration/roles-and-permissions/)
