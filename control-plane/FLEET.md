# Persistent agent fleet

Paperclip on Legion is the sole orchestrator for this portfolio.
Kasm Workspaces on Omen owns desktop sessions, graphics and persistent profiles.
Keep both machines available as Coolify targets. Target eligibility grants no authority to deploy unrelated workloads.

Read the [Legion profile](https://github.com/heymegabyte/agent-skills/blob/main/machines/legion-linux-workstation.md) and
[Omen profile](https://github.com/heymegabyte/agent-skills/blob/main/machines/omen-linux-workstation.md) before host operations.
Verify the current host, user, private origin, service revision and intended company.

## Architecture and authority

- Keep agent-skills outside product loops. Work there only for authorized shared policy changes.
- Use [Paperclip](https://swarml.ink) through Cloudflare Access and native authentication.
  Keep the controller and PostgreSQL private on Legion.
- Apply [homelab routing](../rules/homelab-routing.md) before dispatch. The 128 GB Proxmox server hosts Coolify, PBS, OPNsense and Home Assistant.
- Prioritize [Kasm](https://kasm.megabyte.space) on Omen. Allow guarded Ollama and CPU indexing. Keep CI, agent scheduling and controller failover elsewhere.
- Coolify runs in Proxmox VM 100. VM 101 and the former Kasm VM 102 are retired.
  See the [retired machine record](https://github.com/heymegabyte/agent-skills/blob/main/machines/ubuntu-proxmox-primary.md).
- Allocate no GitHub runner capacity. Leave Actions disabled and do not enroll hosts.
  Require a verified drain and owner authority for remaining listener removal.
- The old `fleet.json` and manual caller templates retain historical runner identities.
  Never use these records to grant work, start a schedule or restore the former VM.
- Keep operator sign-in and consent with the user. Use scoped Infisical references.
  A working browser session gives no evidence of native CLI or MCP access.

## Dispatch and release

1. Confirm the company, ready owner, goal, primary workspace, approvals and live project status.
   Honor pause and stop signals, local holds and the repository's `/run-the-loop` instructions.
2. Use the existing CEO routine. Prioritize incidents and shared theme.tools work.
   Count live project leases separately from recent successes, queued runs and coalesced ticks.
3. Estimate local capacity on Legion first. Rank ready placements by expected time to verified integration.
   Include queue, provisioning, transfer, execution, validation and review.
   Prefer owned compute when estimates are comparable. Use OpenCode through LiteLLM for DeepSeek.
   Apply the [provider rules](../rules/agent-provider-policy.md) to model selection and review.
4. Use qualified, already-funded overflow for independent work when it materially improves that time.
   Qualify Daytona and E2B separately. Keep Cloudflare as backup.
   Verify identity, isolation, headroom, worst-case reservations, return and cleanup first.
5. Check out the issue atomically and take one scoped lease. Reserve paths and public contracts.
   Use a detached checkout of pinned main. Keep unpublished or unverified work recoverable.
6. Use one durable queue and one publisher per repository. Test the combined change on current
   main, obtain independent review and fast-forward only the tested SHA. Rebuild on races.
7. Verify the deployed revision and live journey. Reconcile leases and cost holds after restart.
   A missing provider identity requires investigation before any further create or release.

Keep reusable provisioning in install.doctor and agent instructions in agent-skills.
The swarml.ink and omen.megabyte.space repositories own their service procedures.
Keep direct Cloudflare API Code Mode separate from existing MCP portal routes.

## Historical reference

The sections below describe the former Ubuntu fleet and its recovery artifacts.
They are retained for interpreting old records only. Do not execute the old bootstrap,
gateway, login, runner registration, scheduler or publication commands on this fleet.
For current operations use the host profiles above and the owning service runbooks.

### Historical · State, workspaces and publication

- `~/ai/repos/<repo>`: persistent canonical checkouts and shared skill source.
- `~/ai/worktrees/<repo>/<run-id>`: isolated run workspaces based on current `origin/main`.
- `~/ai/runners/worker-01..03`: independent persistent runner registration/state.
- `~/ai/logs/<run-id>`: correlated private diagnostics and sanitized run records.
- `~/ai/state`: machine observations and rebuildable SQLite FTS index.
- `~/.openclaw`: single primary Gateway, sessions, configuration and authentication.
- `~/.codex`: existing official Codex authentication and native history, preserved.
- `~/.claw-router`: account registry, isolated Claude profiles, cached account observations.
- `~/.config/opencode`: OpenCode provider configuration and shared skills.
- `~/.config/agent-fleet`: protected local UI credential and optional fallback host secret store.

**Main is the normal working branch.** No PR-only policy, feature-branch default or branch protection is imposed. Worktrees use detached HEAD only to isolate durable runner jobs from shared canonical checkouts. The runner resolves the fetched main revision, requires a clean worktree and pushes the checked commit with `git push origin <commit>:refs/heads/main`. It confirms the exact main revision with `git ls-remote`. No force push, automatic `git add -A`, destructive reset or silent conflict resolution. When publication is unverified, inspect the retained worktree and remote history before retrying. A verified push can still require local cleanup. Feature branches are exceptional: actual conflicting simultaneous work, experimental work or intentionally isolated tasks.

An explicit AI command may fan out once to the requested, authorized repositories within available runner capacity. Resolve repository identities, skip paused projects, deduplicate each target and track the run ID per repository. Reconcile pending requests before retrying. A repository-scoped filesystem lock serializes conflicting writes and publication. Independent repositories may execute concurrently. No global job lock or durable execution queue is required.

Each Actions run propagates a repository/run-ID/attempt correlation ID through the Gateway message, native CLI child environment (`AI_RUN_ID`), telemetry, diagnostics, result report and GitHub artifact. The CLI adapter reads only non-secret correlation context; official CLIs retain subscription auth. Native CLI command counts/exit codes and numeric usage are observable in compute records; raw command contents remain private; unknown model/headroom/reset values remain unknown.

### Historical · Evidence and recovery

The workflow requests 90-day retention for `run.json` and `summary.md`. Check the upload result and effective retention limit before relying on the artifact. The step summary includes project/runner, times/duration, objective, actual base/result commits, committed files, observed compute, reported checks/deployment evidence, warnings/failures, next actions, links and timeline. Missing checks and deployment data do not imply success. Local raw stderr/model transcripts stay private and are not uploaded. A fallback finalizer covers preflight/interrupted failures when GitHub can still execute final steps.

The next authorized run inspects actual git/worktree state, available run history, task/context files, commits and tests. Worktrees from failed runs are retained; never reap them without checking their changes and commits. Do not create an issue per run or build a queue to reconstruct execution state.

Git/files are canonical memory. `python3 control-plane/fleet.py index` derives a local SQLite FTS index from skills, requirements/context and run summaries; `search 'query'` retrieves provenance-bearing excerpts. Delete/rebuild it at any time. Cloudflare AI Search/D1/R2 can be introduced if a concrete retrieval need justifies them; they are not canonical ledger replacements. No Cloudflare database is required; the fleet dashboard uses a dedicated Cloudflare Tunnel and owner-only Access application.

### Reading search results

- From the source checkout, run `python3 control-plane/fleet.py search "payment routing"`. Results show up to 20 matches. Known historical records follow the other matches and carry a `[Historical record]` prefix.
- Add `--history-only` to inspect the legacy campaign and pruning ledgers, retrospectives, archived OpenSpec changes, October OpenClaw research and prior run summaries. The search uses the existing local index.
- Treat excerpts as leads. The label comes from known source paths. Its absence cannot establish authority or freshness. Check current project instructions and the full source before acting on a match.

### Historical · Operator commands

Run the following commands from the trusted fleet host with a full source checkout. The packaged guide omits host profiles, private configuration and rollout tools.

```bash
# Host health and independent runner processes
openclaw health --json
systemctl --user status openclaw-gateway agent-fleet-ui agent-runner-{01,02,03}
cr --provider codex doctor codex-primary
cr --provider codex status --json
cr status --json

# Complete each subscription login interactively (isolated official Claude CLI)
fleet-account-login claude-1
fleet-account-login claude-2
fleet-account-login claude-3

# Only for an authorized direct DeepSeek probe. This can incur charges.
~/ai/repos/agent-skills/bin/opencode-deepseek.sh run -m deepseek/deepseek-chat 'Reply with exactly OK.'

# Authenticated local UI; opens browser without printing its credential
fleet-ui-open

# Preview the enabled roster with a reviewed 40-character commit ID in SHARED_SHA
python3 -B ~/ai/repos/agent-skills/control-plane/update-callers.py "${SHARED_SHA:?Set the reviewed commit ID}" --dry-run
```

### Historical · Preview and publish manual callers

- Review the enabled repositories in `control-plane/fleet.json` and the shared workflow at the selected commit. Registration does not publish callers. Disabling a roster entry leaves any existing workflow in place.
- The preview compares local files and reports each caller it would create, update or leave unchanged. It checks local paths and Git caller edits. It does not query GitHub or confirm remote readiness. Resolve any reported conflict before proceeding.
- Omitting both switches writes local files across the enabled roster. Use disposable copies for inspecting generated YAML. Local generation in the live checkouts can leave edits that block a subsequent push.
- Only with separate authorization for every enabled target, replace `--dry-run` with `--push`. Start from clean synchronized main checkouts. Confirm the revision is trusted and that each target permits workflow updates. The shared lookup checks commit identity and file existence only.
- Publication runs separately for each repository. On interruption compare local commits, remote main and the caller bytes for every target before retrying. Preserve any unpublished work. A push does not enable or dispatch the workflow.

`agent.megabyte.space` is the human UI and repository. Owner-authorized publication uses Cloudflare Tunnel → loopback `http://127.0.0.1:18888`, with owner-only Cloudflare Access email PIN login. Both cloudflared and the Python origin verify Access JWTs; local credentials cannot authenticate remote requests. Enabled systemd user services `agent-fleet-ui` and `agent-fleet-cloudflared` restart automatically and user linger handles boot/logout. Setup/recovery lives in the dashboard README and private machine README. Controls dispatch one/all projects, enable/disable their GitHub workflows and pause/resume all. Use all-project dispatch only when the command explicitly covers the full eligible roster. Review the actual caller triggers before enabling a workflow. Older copies may retain schedules. This does not publish desktop VNC or the OpenClaw Gateway.

On machines with no existing broker, `get-secret` can use the explicitly protected local fallback installed by bootstrap; `fleet-secret-import NAME` accepts hidden input and refuses overwrites. Its files are mode 0600 under a mode 0700 directory and never committed. This is a local fallback, not a replacement for an existing encrypted recovery store. Bootstrap preserves any pre-existing `get-secret`.

### Historical · Security implications

This is a trusted-owner development fleet. Runner jobs and native CLI tools execute with the host user's access, including persistent credentials and repositories. Cross-agent session visibility is intentionally `all`, with unrestricted agent-to-agent access. Accounts share configured skills/context. This exposes project/session context across agents and does not isolate mutually untrusted tenants. Native CLIs receive autonomous tool permission as authorized by the owner. Do not enable untrusted pull-request/fork triggers on these privileged runners. The runner group is restricted to the approved project repositories; public-repository access is needed for the owner's public projects.

Official OAuth credentials are never committed, uploaded, parsed into the UI or repurposed as APIs. Router cached usage is best-effort; stale/unknown values remain labeled. UI API/control requests require authentication; state is private, cookies are HttpOnly/SameSite=Strict, mutation endpoints validate origin/host/action headers and repository allowlists. All local services bind loopback. User linger keeps systemd services alive after logout and across boot without requiring root execution.

### Historical · Source verification

Installation and adapter contracts were checked against official/current-project guidance on 2026-10-06:

- [OpenClaw installation](https://docs.openclaw.ai/install) and [CLI backend plugins](https://docs.openclaw.ai/plugins/cli-backend-plugins).
- [Claw Router](https://github.com/dennisonbertram/claw-router), including Codex registration in place and provider-scoped usage-aware policy.
- [Official Claude Code setup](https://code.claude.com/docs/en/setup) and installed `claude auth` help.
- [Official Codex authentication](https://developers.openai.com/codex/auth/) and installed CLI help/login status.
- [OpenCode providers](https://opencode.ai/docs/providers/) and configuration schema.
- [GitHub persistent self-hosted runners](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/add-runners).

The retired machine record is in `machines/ubuntu-proxmox-primary.md`. Add separate profiles for macOS or additional Linux/VM hosts rather than copying this machine's identity or credentials.

Shared skills synchronize through `agent-skills-sync.timer` every fifteen minutes. Dirty owner edits defer synchronization; updates require a fast-forward. This timer refreshes skills/search only and never schedules project loops.

### Historical · Desktop machine repositories and remote access

Each persistent desktop should have its own private GitHub repository named for its remote-access hostname, separate from product repositories and the shared skill source. The primary Ubuntu desktop uses `ProfessorManhattan/ubuntu.megabyte.space`, with its checkout at `~/ai/repos/ubuntu.megabyte.space`. Machine repositories are excluded from product `/run-the-loop` dispatch. Machine identity records the repository and remote-desktop URL so other agents can discover them.

Back up an explicit allowlist of non-secret recovery configuration and service definitions to git, committing only changes and pushing after GitHub registration. Never mirror the whole home directory or commit OAuth state, private keys, passwords, browser profiles, tunnel/API tokens, raw transcripts or unrelated project files. Full disks/personal data belong in appropriate Proxmox/encrypted backups; project source belongs in its own repository.

Ubuntu desktop access currently remains loopback-only GNOME VNC. Public desktop exposure through ubuntu.megabyte.space was cancelled. The owner SSH route below is separate. The deskl.ink setup was deferred. Proxmox is the recovery console. Do not provision a public Tunnel/Access hostname unless the owner requests it again.

On this eight-CPU/15-GiB primary desktop, registered workers and OpenClaw Gateway descendants share `agent-fleet.slice`: CPUQuota=600%, MemoryHigh=8G, MemoryMax=10G. Gateway Nice=5 gives interactive desktop processes precedence. Independent worker services still provide three concurrent slots; aggregate limits include native compute launched by the Gateway.

### Historical · Infisical secret provider

`get-secret NAME` resolves an existing environment value, an explicitly owner-selected protected local source, then configured Infisical. Provider failures fail closed; no automatic fallback to a different region or stale local value. `get-secret --exists NAME` checks availability without printing. Protected fallback files remain supported when no provider is configured. Explicit local selections are a mode-0600 JSON list of names in `~/.config/agent-fleet/local-secret-overrides.json`; selected files must be owner-only regular files under the protected secrets directory.

Primary Ubuntu uses US `https://app.infisical.com`, Megabyte Labs / Agent Fleet / prod / root. Its project-scoped viewer Machine Identity is separate from the desktop-us human CLI profile. Unattended systemd retrieval, machine read and denied-write are verified. Five explicitly selected host Cloudflare credentials were copied from the previous EU source; prior EU configuration is retained privately for deliberate recovery, not automatic fallback. DeepSeek remains an owner-selected protected local source and its direct API/OpenCode path is verified. Current machine observations belong in its profile.

The official CLI transport receives Universal Auth credentials and short-lived tokens only through its consuming subprocess environment, never argv or GitHub Actions command files. The alternative direct-HTTPS transport needs no CLI. Both retrieve individual names, avoid bulk export/logging, and keep fetched values in memory. Protected Machine Identity credentials persist for unattended authentication across reboot; human login is not the runner identity. Credential/config files are mode 0600 and excluded from git snapshots. No local Cloudflare AI Gateway.

Manual enrollment: `fleet-infisical-setup` accepts a verified HTTPS US/EU/self-hosted origin, project ID, environment, folder and hidden Machine Identity client credentials. The primary host's owner-session enrollment tool is `scripts/enroll-infisical-us.py` in its private machine repository; it validates reads/denied writes before atomic provider replacement. Complete recovery and scope details live in that README. Import additional secrets into the intended US project/environment using Infisical's own tools; do not silently merge unrelated project scopes or commit credentials.

### Historical · Optimized turn implementation (2026-10-09)

The coding-turn entrypoint is [the runtime policy](RUNTIME.md); this document is operational detail. Native CLIs receive OpenClaw policy through an explicit system-prompt-file contract while retaining native tools/system instructions. Generic CLI adapters use fresh native sessions; persistent memory comes from git/context/receipts, not an unimplemented native resume claim. OpenClaw/native context windows and compaction are distinct; do not promise blanket caching or a fixed token reduction.

Treat bounded `context.json` project excerpts, prior receipts and retained paths as hints. Review the selected route and any actual fallback in the run record. The adapter in `control-plane/openclaw-fleet/cli.py` supports more routes than the manual workflow exposes. Manual callers offer `codex`, `claude` and `deepseek`. Use the provider policy for current task assignments and escalation. Adapter-owned absolute deadlines terminate child process groups; immediate cancellation across the Gateway boundary is not yet guaranteed, but the deadline remains enforceable. Repository lease waits have a bounded deadline.

Native/OpenClaw child environments exclude GitHub Actions control files and runtime credentials. Never export fetched secrets to GITHUB_ENV/GITHUB_OUTPUT or raw logs. This is hygiene on a trusted-owner host, not tenant isolation: autonomous tools still possess the host user's access. Published telemetry omits raw command text and bounds numeric usage/events. adapterSha256 identifies the exact captured plugin snapshot; adapterRevision remains unknown when no git metadata accompanies it. DeepSeek resolves the canonical wrapper from the machine profile rather than the plugin capture directory. A confirmed public-log exposure was contained by deleting affected logs; exposed credentials require owner rotation. No credential values are retained in this repository.

Completion reports are validated before Markdown. Failed checks and empty turns without meaningful actions prevent publication. Result commits must descend from the base. Clean worktrees with submodules are retained with a warning instead of misclassifying successful published work as a failure. Inspect submodule changes/unpublished work before manual cleanup; no destructive automatic cleanup is performed. failureCategory/failureFingerprint support diagnosis on the next authorized run, without queues/issues or policy pauses.

Run `python3 control-plane/portfolio-health.py` for derived health and failure streaks; `--local-only` avoids GitHub calls. Run `python3 control-plane/skills-doctor.py` for metadata/provenance/link checks; it does not prove live eligibility. Skill sync now adds links to new valid shared skills across every Claude profile, Codex, OpenCode and OpenClaw while preserving owner overrides. Skill authoring documentation lives at spec/AUTHORING.md and templates are not runtime skills.

Preview local sync with `node bin/fleet-cr-sync.ts --dry-run`. From a source checkout install the pinned dependencies first with `npm ci --ignore-scripts`. The preview counts file changes and mode updates. It skips registry refresh and telemetry rotation. Running without the flag applies changes. A nonzero exit can mean partial changes, so inspect the reported stages before retrying. Routine sync leaves database maintenance, scheduled jobs, backup removal and repository convergence to their respective owners.

Regression suite: `python3 -m unittest discover -s control-plane/tests -v`. Workflow shell contracts use PyYAML in the test environment; runtime code otherwise uses Python stdlib. The [October 2026 research report](https://github.com/heymegabyte/agent-skills/blob/0051534c9a3137770cda824b2cfea7f7c19b9532/control-plane/research/openclaw-optimization/_ideas.md) records nine of 30 candidates as implemented. From a source checkout, run `python3 control-plane/verify_research.py` to compare its decisions, citations and totals with the archived JSON offline. Check current fleet status separately.

Runner preflight: `python3 control-plane/runner_safety.py` detects the known unsafe Infisical bulk-export hook. `--repair` removes only recognized hook references, preserving unrelated environment entries/hooks; restart idle runners afterward. Registration fails on that known pattern and preserves existing runner-group repository approvals. The runner-ops bootstrap now configures individual broker lookups instead of bulk job injection. Exposed Browserbase/Cloudflare/E2E credentials still require provider rotation.

### Historical · Paperclip and owner remote development

The former Ubuntu deployment hosted Paperclip at https://swarml.ink, separately from the fleet UI. Owner-only Cloudflare Access precedes Paperclip's native account authentication. Paperclip goals/agents may be configured deliberately; keep their operation independent of GitHub Actions. In Paperclip (`https://swarml.ink`), agents and sync tooling use **Sub-tasks (`parent_id`)** whenever appropriate, wire **Parent** (`parent_id`), **Blocking** (`blocks`), and **Blocked by** (`blockedByIssueIds` / `issue_relations`) whenever appropriate, populate **Reviewers** (`QA-Verification`, `AppSec`, `A11y-Auditor` + `review_policy = 'not_creator'`), **Approvers** (`Architect`, `Release-Manager`, `CEO`), **Monitor** (`monitor_next_check_at`, `monitor_notes`, `monitor_scheduled_by = 'assignee'`), and **Watchdog** (`issue_watchdogs`: `SRE` or `Swarm-Dispatcher`), and use **Decisions** (`/MEG/decisions`, `issue_thread_interactions` `kind = 'ask_user_questions'`) strictly to ask the user questions to clarify instructions or provide recommendations and scope expansions. Owner SSH through ubuntu.megabyte.space uses Cloudflare Access plus an enrolled owner SSH key, loopback-only OpenSSH, and persistent systemd services. Mac Emdash imports the ubuntu.megabyte.space SSH config alias so its local cloudflared ProxyCommand is honored. Desktop VNC remains private. Installation, pinned versions, host-key fingerprint, local private backups and complete recovery commands belong in the private machine README; live state belongs in the machine profile. Never put database passwords, tunnel/SSH keys, Paperclip auth state or backup archives into git.
