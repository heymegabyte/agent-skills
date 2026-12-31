# Host, skills and connector configuration

Treat each host and account as a separate deployment. These instructions complement [Orca's registry](https://orca.dev/docs/cli/skills), [MCP servers](https://orca.dev/docs/agents/mcp-servers) and the installed CLI. Replace `ORCA` with the trusted executable for this session.

## Prepare one host

- Check `ORCA host list --json`, the current project and the intended worktree. Respect user-selected machines. Use exact IDs if two host kinds have the same label. Verify the branch, base revision, workspace and installed agent on that host. Plain folder workspaces have no automatic Git isolation.
- On paired servers compare `ORCA project setups --environment local --json` with `ORCA project setups --environment {server-id} --json`. For a new federated worktree require a matching project ID, a ready non-folder setup, a repo ID and a host local to the answering server. Use its `--repo id:{repo-id}` with `--on {server-id}` and a supported new worktree mode. For an existing workspace use its full server-side worktree selector. Later inspections route by Dispatch. An SSH target behind the server cannot be substituted for a local setup. See [orchestration placement](https://orca.dev/docs/cli/orchestration).
- Keep [remote servers](https://orca.dev/docs/remote-servers) on an authorized private network. Each execution host needs its own CLI installation, accounts and sign-ins. Do not expose a remote runtime or pairing links publicly. [Antigravity](https://orca.dev/docs/agents/antigravity) and Gemini CLI have different agent IDs. Use a local supported host for supervised Antigravity workers. The documented trust preparation does not cover SSH.
- Before creating a child inspect the primary checkout's `.worktreeinclude`, shared directories and archive scripts, plus the child's prospective `orca.yaml` setup and tabs. Keep credentials and writable database directories out of copies and shared directories. Use [host secrets](https://orca.dev/docs/model/secrets-and-environment) only where every receiving process is authorized. Never put keys in a prompt, worktree comment, project file, shared skill or worker receipt.

## Install and refresh selectively

```text
ORCA skills list
ORCA skills install --local --skill orca-cli --skill orchestration --dry-run
ORCA skills update --all --dry-run
```

Review the printed locations. When authorized, install only the missing bundled skills using the same local options without `--dry-run`. Select existing project agent folders as needed. Keep custom skills such as `orca-coordination` separate from Orca's managed stubs. Preserve modified files and use the published revision of this package in each target repository. Run the dry run on each SSH, WSL and remote host. Verify actual discovery in new agent sessions. Never assume a portal account was changed by a local install.

| Need | Installed guide to load on demand with `ORCA skills get` |
|---|---|
| Workspace, terminals, browser, files or scheduling | `orca-cli` |
| Supervised workers and task graph | `orchestration --full` |
| Native desktop UI | `orca-computer-use` |
| Linear issues | `orca-linear` |
| Authorized iOS simulator or Android test device | `orca-emulator` or `orca-emulator-android` |
| Workspace isolation recipes | `orca-per-workspace-env` |
| Extension development | `orca-plugin-authoring` |

## Apply a single route per operation

Use Paperclip's governed connections inside its runs. Within permitted routes, prefer the primary Cloudflare MCP for supported actions. A [Cloudflare API MCP](https://github.com/cloudflare/mcp) controls Cloudflare resources. Reaching another service through Cloudflare requires a configured gateway that actually exposes it. Check the endpoint's tool inventory before choosing it.

| Need | Route and evidence |
|---|---|
| Cloudflare change | Resolve the account and resource with a read, confirm the exact change and delegation limits, execute once and read the resulting state. |
| Repository checks or linked issues | Prefer authorized native [hosted reviews](https://orca.dev/docs/review/github), [Linear](https://orca.dev/docs/review/linear) or [Jira](https://orca.dev/docs/review/jira) if the worktree link, scope or review context materially helps. Resolve a single authoritative task and link external IDs without mirroring every update. |
| Other app covered by Composio | Use the approved [LiteLLM MCP gateway](https://docs.litellm.ai/docs/mcp) and discover the actual Composio tools, including gateway prefixes. Verify the intended user, connected account, project, tool schema and access. For the search-based interface use its returned session ID and schema lookup before execution. For a limited toolkit call only the advertised tools. Keep [per-user session endpoints](https://docs.composio.dev/docs/sessions-via-mcp) and credentials private. |
| UI-only workflow | Prefer the user's specified, authorized Browser MCP or computer-use tool. Check account and target visually, inspect, act once and inspect again. For Orca's browser select the intended worktree, tab and profile. For desktop actions check `ORCA computer permissions --json` and `ORCA computer capabilities --json`. Hand sensitive sign-in steps to the person. Keep screenshots and page details free of unrelated data. |

In Settings → MCP servers (or Skills & MCP), choose the execution host. Inspect **In your agents** and repository entries before adding an endpoint. Select the relevant agents and only the necessary workspaces. Review **Workspaces added later**. Avoid sharing one sign-in across different principals. Prefer URL servers that can authenticate securely. A command server with shared process mode does not run in the workspace directory.

Orca's **Copy from** copies definitions without credentials. **Move to Orca** edits original settings. Avoid migration or a second registration until you have reconciled both inventories. For Antigravity terminal, Orca can request consent to manage its own entries in the CLI's file. Antigravity chat obtains servers at launch. Recheck a structured chat with `/mcp` and restart only idle terminals when needed. Test a harmless scoped read from the actual consuming session. The probe's server count cannot establish this.

For [bots](https://orca.dev/docs/bots/security), restrict requesters and tool grants individually. **Your MCP servers** is off by default and can expose broad host access if enabled. Keep bot-specific connectors separate. A [direct Composio key for an Orca bot](https://orca.dev/docs/bots/connectors) creates a separate route. Keep Composio behind the approved LiteLLM path here. Review chat permission mode, bot scopes and connector identity before accepting requests.

## Host isolation and client checks

For a Paperclip-owned workflow, review **Use worker agents** and **Track tasks and questions** globally and on each bot. Both default on in [Orca 1.4.327](https://github.com/stablyai/orca/releases/tag/v1.4.327). Keep them off on a bot that must not delegate or duplicate task ownership. Leave **Your MCP servers** off and exclude new workspaces by default for personal grants. [Claude accounts](https://orca.dev/docs/agents/claude-code) share a sign-in for Orca-managed MCP servers. Keep personal Composio access on an isolated human client through the approved LiteLLM route. Never assume that switching Claude accounts changes a host-managed sign-in.

On an authorized isolated test host, verify the intended operator can read a harmless private fixture. In separate sessions switch to a second account, inspect the test bot and a separately provisioned child with the same restricted scope. Check both tool visibility and the fixture's authorized access controls. The other account, bot and child must lack the personal grant. Do not enable production delegation for a test. Record an untested child as unknown. Stop on any unexpected access and review assignments. Repeat on account or scope changes and after automatic Claude or Codex updates. [Record the actual results](verification.md).

[Structured chat](https://orca.dev/docs/agents/native-chat) requires supported local macOS, Linux or native Windows, a managed SSH server or a compatible paired server. Direct SSH and WSL without that support require terminal sessions. Gemini structured chat needs Gemini CLI 0.68.0 or newer. Antigravity needs `agy` and this workflow restricts supervision to a verified local host. [Codex WSL accounts](https://orca.dev/docs/agents/codex) mirror only `config.toml` and `AGENTS.md`. Check installed skills independently in each distro. A projectless thread, a snoozed thread or **Mark as done** in Threads V2 cannot prove repository placement or task completion.

## Keep schedules independent

List existing jobs with `ORCA automations list --json` and compare them with Paperclip routines. When an explicitly requested job belongs in Orca, start with a [disabled definition](https://orca.dev/docs/cli/automations). This illustrative command saves a schedule and therefore requires an authorized target.

```text
ORCA automations create --name "Review integration drift" --trigger weekdays --time 09:00 --timezone {iana-zone} --prompt "Compare installed project skills with the approved manifest. Report discrepancies privately. Make no changes." --provider codex --repo id:{repo-id} --disabled --json
```

Inspect `ORCA automations show {automation-id} --json` for the intended host, provider, target, prompt, timezone and disabled state. Where available, configure an approved read-only precheck to skip scheduled runs without work. Manual runs do not enforce that precheck. Inspect `ORCA automations runs --id {automation-id} --json` for skips and actual results. Keep a single scheduler for this task.

## Verify a rollout

In a trusted test workspace, have one authorized agent read a harmless project fact. Record the execution host, client type, scope, expected route and redacted result. Check a second, excluded workspace against the permission display. Confirm the same skills are discoverable on each intended client. If access is too broad, undo only the affected assignment, refresh the appropriate session and verify again. Never widen grants to cure a missing capability.

## Diagnose skill discovery pressure

- Record the exact host, worker, model, version, warning and active roots. Separate discovery metadata from injected prompts and tool output. Never log private prompts.
- Run `node bin/compact-skill-profile.mjs` from agent-skills to measure the catalog. The 6 KiB regression target is local. Worker accounting may include tools, paths and inherited plugins.
- If the worker supports isolated discovery, run `node bin/compact-skill-profile.mjs --create NEW_DIRECTORY` on its host. Use that directory as the only agent-skills source in the worker. Keep built-in safety instructions.
- Start a fresh worker. Resolve a named specialist and route an implicit request. Verify the warning is gone and both tasks work. Restore earlier roots on regression. Rebuild in a fresh directory when the checkout moves.
- Avoid scanning global, project and plugin copies of one catalog in the same worker. Do not remove user skills or silently enlarge the provider context window.

## Verify a Codex worker

- Run `node bin/worker-skill-budget.mjs` from the affected project using the trusted script location and the worker's actual account home. This local CLI check excludes some account plugins and Orca’s native chat skill.
- Compare active name and path pairs with compressed discovery at 10,000 tokens and a stress run at 2,500. The uncompressed stress run is a control. A small catalog can pass both.
- Codex 0.179.0 [caps configured metadata at 10,000 tokens](https://github.com/openai/codex/blob/rust-v0.179.0/codex-rs/ext/skills/src/render.rs). Whole omitted entries trigger the warning.
- Where supported, test `features.compress_skill_paths = true` with the active configuration. It is experimental. Revert if any name or resolved path changes. Never hide the warning or disable discovery.
- Treat the standalone reference as a control. The first Codex response can precede account plugin discovery. Measure the completed chat on its own host.

### Check a native Mac chat

1. Confirm the local project, trusted Codex account and normal approvals. On a new install, review Yolo mode and per-agent overrides before launch.
2. For a plugin-dependent task after a restart or catalog change, open a blank chat. Look for an expected account skill in the `/` menu before submitting. Clear the menu query. A visible menu item is a readiness signal. Verify the resulting chat independently.
3. In two fresh single-turn Codex chats, request a named specialist and an unnamed task. Verify the answers against source and inspect both chat headers for budget warnings.
4. In the original project, check the newest chat. Use a trusted script path.

```sh
bun ~/.agentskills/bin/worker-skill-budget.mjs --latest-orca
```

The latest mode requests up to 16 indexed editor threads in the current project and account. It inspects one native Orca rollout under the active Codex home. It requires a unique newest match under 24 hours old. A tied timestamp, unknown layout, identity mismatch or incomplete chat stops the check. It never falls back to an older success.

To check a specific chat or compare both, supply each trusted local rollout explicitly.

```sh
bun ~/.agentskills/bin/worker-skill-budget.mjs --orca-session /absolute/path/to/rollout.jsonl
```

- The check reads one file locally and uses the subscription launcher for a temporary Codex app server. It adds the installed Mac chat skill root to that process only.
- After account and plugin discovery, it requires two stable inventories. It compares names and resolved files, preserves same-name routes and counts explicit-only policies separately. It prints counts and flags. Keep paths, account data and raw chat logs private.
- Compare `missing` and `unexpected` with `missingFromPluginCache`. A versioned path change can contribute to both totals. A plugin refresh can change the first list without a budget warning.
- If the missing pairs are all cached plugins and no warning appeared, verify the active account, let plugin discovery settle and retest in a new chat. Reconcile completed work before retrying any action with side effects.
- Exit 0 means the eligible inventory matches with no recorded budget warning. Exit 1 signals a warning or mismatch. Exit 2 means unavailable evidence. Check the account, project, version and extra roots.
- This check covers default macOS Chat UI with system Codex and the standard Orca app location. Inspect the actual client for startup notices, which can be absent from the rollout. Recheck after provider or catalog changes.
