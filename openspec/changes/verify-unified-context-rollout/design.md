## Evidence review

The [rollout report](./evidence.md) records observations through `e7d10c53`. Treat them as dated measurements. A later successful run can resolve a failure for its tested configuration. Other hosts and registered workers still require their own receipts.

At `7b59a548` on macOS arm64, all 29 checks in `npm run context:verify` passed with Codebase Memory 0.12.1 and RTK 1.2.1. Use the absolute paths in the [local procedure](./evidence.md#repeatable-local-contract-suite). The two Gemini adapter tests for alias selection and complete response handling also passed in both implementations. These tests use fixtures. No historical account, gateway or remote job was replayed.

For a fresh local check, run `bin/with-subscription-cli.sh agy login --status` and retain only the exit status. [Antigravity documents the exit codes](https://antigravity.google/docs/cli/reference/). A successful result covers the selected Antigravity session. Check [Gemini CLI authentication](https://geminicli.com/docs/get-started/authentication/) separately when the executable is a distinct client.

### evidence.md

- Lines 1–14. Keep baseline and later revisions distinct when comparing detached checkouts. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 15–26. Each completion row needs an observable outcome, including errors returned inside successful protocol responses. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 27–32. Read the matrix per host, profile and version. Discovery alone does not verify a call. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 33–34. Restrict the compaction recovery result to the tested Codex session. [developers.openai.com](https://developers.openai.com/codex/app-server/).
- Lines 35–38. A loaded plugin and a completed native tool call provide different evidence. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 39–41. Runner service availability cannot prove a registered job selected the intended profile. [docs.github.com](https://docs.github.com/en/actions/concepts/runners/self-hosted-runners).
- Lines 42–46. Keep local sign-in separate from gateway identity and sandbox permissions. [antigravity.google](https://antigravity.google/docs/install/?tab=cli).
- Lines 47–52. Preserve the original suite counts by revision and record the executable paths used for the rerun. [nodejs.org](https://nodejs.org/api/typescript.html).
- Lines 53–66. Compare presented bytes within one run. The separate 650 and 667 byte previews are distinct observations. [github.com](https://github.com/rtk-ai/rtk).
- Lines 67–74. Configuration on Legion applies only to the profile actually loaded. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 75–80. Resolve the executable under the controller’s working directory and PATH. [docs.volta.sh](https://docs.volta.sh/reference/which).
- Lines 81–94. Separate gateway dispatch from MCP discovery and model-issued requests. [developers.openai.com](https://developers.openai.com/codex/mcp/).
- Lines 95–100. Keep the runtime and staged revision together when reproducing TypeScript loading. [nodejs.org](https://nodejs.org/api/typescript.html).
- Lines 101–108. Check the task-bound configuration passed to the child process. [developers.openai.com](https://developers.openai.com/codex/mcp/).
- Lines 109–114. A healthy gateway still requires a task receipt. [docs.openclaw.ai](https://docs.openclaw.ai/gateway/health).
- Lines 115–122. OMEN evidence belongs to the default Codex profile tested. [developers.openai.com](https://developers.openai.com/codex/app-server/).
- Lines 123–126. Match the exposed tool names before attributing an invocation. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 127–132. Separate provider canaries from hook execution. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 133–138. Verify persisted activation with a fresh session. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 139–142. Require results from both the graph and Context Mode in the bounded task. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 143–150. Staging a launcher leaves effective gateway configuration to be proven separately. [docs.openclaw.ai](https://docs.openclaw.ai/cli/config).
- Lines 151–156. Distinguish explicit server configuration from restricting ambient discovery. [code.claude.com](https://code.claude.com/docs/en/cli-reference).
- Lines 157–162. Plugin registration can precede dependency resolution and execution. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 163–168. Keep empty and minimal configuration controls separate from provider access. [opencode.ai](https://opencode.ai/docs/config/).
- Lines 169–176. Compare the embedded process version to the hook floor. Node-API has its own version field. [nodejs.org](https://nodejs.org/api/process.html#processversion).
- Lines 177–184. Retain version and plugin evidence for each staged candidate. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 185–190. Apply the permission boundary to each tool in the combined run. [opencode.ai](https://opencode.ai/docs/permissions/).
- Lines 191–196. Treat the 401 as a failed attempt on one route. The later Legion canary is distinct. [docs.litellm.ai](https://docs.litellm.ai/docs/proxy/virtual_keys).
- Lines 197–202. Validate persistent Claude hooks separately from one-off server loading. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 203–213. Compare each token category independently. The combined run took 9.89 times as long and requested an extra outcome. [platform.claude.com](https://platform.claude.com/docs/en/build-with-claude/prompt-caching).
- Lines 214–221. Separate the implementer environment from the independent review. [opencode.ai](https://opencode.ai/docs/config/).
- Lines 222–227. Separate persistent discovery from a loopback provider turn. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 228–231. Report the Bun runtime and emulated Node version separately. [nodejs.org](https://nodejs.org/api/process.html#processversion).
- Lines 232–235. A successful LiteLLM turn covers the tools the model actually used. [opencode.ai](https://opencode.ai/docs/permissions/).
- Lines 236–241. Preserve the Carbon failure for that release. Check generic and explicit selectors independently. [antigravity.google](https://antigravity.google/docs/cli/reference/).
- Lines 242–249. Limit persistent activation evidence to the tested hosts. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 250–253. Scope approved execution to the model, permission set and observed tool results. [opencode.ai](https://opencode.ai/docs/permissions/).
- Lines 254–257. A review procedure alone cannot establish whether a scheduled review ran. [docs.openclaw.ai](https://docs.openclaw.ai/cli/config).
- Lines 258–263. Treat runtime readback as point-in-time process evidence. [docs.openclaw.ai](https://docs.openclaw.ai/gateway/protocol).
- Lines 264–269. Separate the dedicated gateway from other routes on the same machine. [docs.openclaw.ai](https://docs.openclaw.ai/gateway/protocol).
- Lines 270–273. A disposable scheduled profile cannot establish default profile behavior. [developers.openai.com](https://developers.openai.com/codex/app-server/).
- Lines 274–277. Distinguish registered runner services from completed jobs. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/monitor-and-troubleshoot).
- Lines 278–289. Compare each job with its runner identity and pinned workflow revision. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-jobs).
- Lines 290–301. Separate readiness-only jobs from model turns and publishing. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-jobs).
- Lines 302–307. Concurrent SSH reproduction identified the shared daemon rendezvous. Check private runtime directories as well as caches. [github.com](https://github.com/DeusData/codebase-memory-mcp/blob/a7158ac2f48ca646b4527341b76f930f2aeff87e/docs/CONFIGURATION.md#relocating-the-daemon-rendezvous-directory).
- Lines 308–311. Count the overlapping jobs separately from the SSH reproduction. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-jobs).
- Lines 312–315. Restrict the guarded graph result to the observed OMEN checkpoint. [opencode.ai](https://opencode.ai/docs/permissions/).
- Lines 316–319. The 17,062 to 920 byte reduction measures search presentation only. [github.com](https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md).
- Lines 320–334. The five adapter rows total 53 paused and 31 idle. Registration count cannot identify the requested cohort. [github.com](https://github.com/paperclipai/paperclip/blob/master/doc/spec/agents-runtime.md).
- Lines 335–340. The later Legion model receipt supersedes the earlier access failure only for that run. [opencode.ai](https://opencode.ai/docs/permissions/).
- Lines 341–344. A controller lookup verifies one permitted capability. [docs.openclaw.ai](https://docs.openclaw.ai/cli/node).
- Lines 345–350. Keep the Mac Codex run separate from registered Paperclip profiles. [developers.openai.com](https://developers.openai.com/codex/cli/reference/).
- Lines 351–360. A completed protocol call may still contain a shell failure. Preserve exit 127 and the later Mac sandbox result separately. [agentclientprotocol.com](https://agentclientprotocol.com/protocol/tool-calls).
- Lines 361–376. Reconcile placement against observed registrations before reporting coverage. [github.com](https://github.com/paperclipai/paperclip/blob/master/doc/spec/agents-runtime.md).
- Lines 377–382. The retained heartbeat verifies Bash metadata only. Its session fields differ. [github.com](https://github.com/paperclipai/paperclip/blob/master/doc/spec/agents-runtime.md).
- Lines 383–388. The Ubuntu combined turn and explicit recovery do not establish automatic interception. [agentclientprotocol.com](https://agentclientprotocol.com/protocol/tool-calls).
- Lines 389–398. Test refreshed credentials before inferring any subscription issue. The alternate DeepSeek turn used a distinct route. [code.claude.com](https://code.claude.com/docs/en/troubleshooting).
- Lines 399–404. Preserve screenshot hashes as historical identifiers. Current retention requires access to the original bytes. [playwright.dev](https://playwright.dev/docs/screenshots).
- Lines 405–412. Readback proves policy persistence. A registered invocation requires independent evidence. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110.html#name-if-match).
- Lines 413–414. Check effective launch arguments before attributing a managed home configuration. [developers.openai.com](https://developers.openai.com/codex/cli/reference/).
- Lines 415–424. Synthetic permission negotiation exercises the override without proving a provider call. [agentclientprotocol.com](https://agentclientprotocol.com/protocol/initialization).
- Lines 425–428. Agent registration and validation of an unsaved candidate leave execution unproven. [docs.openclaw.ai](https://docs.openclaw.ai/gateway/protocol).
- Lines 429–438. Compare each roster with its own timestamp and registration keys. [github.com](https://github.com/paperclipai/paperclip/blob/master/doc/spec/agents-runtime.md).
- Lines 439–447. Verify the selected provider and authentication route independently of the roster. [docs.litellm.ai](https://docs.litellm.ai/docs/proxy/authentication).
- Lines 448–462. Separate proxy, LAN and host observations by connection path. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/troubleshoot-tunnels/common-errors/).
- Lines 463–473. The later count of 49 OpenCode rows includes five idle and 44 paused. Removing four disposable entries leaves 45 unassigned to the requested cohort. [github.com](https://github.com/paperclipai/paperclip/blob/master/doc/spec/agents-runtime.md).
- Lines 474–478. Keep refusal and timeout results specific to the tested source and destination. [developers.cloudflare.com](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/troubleshoot-tunnels/common-errors/).
- Lines 479–483. Six explicit purposes and 43 missing purposes leave the 30-worker identity unresolved. [github.com](https://github.com/paperclipai/paperclip/blob/master/doc/spec/agents-runtime.md).
