# RTK rollout acceptance

This audit includes the qualification ledger and the hosted private-recovery contract check for `9ee825b9`. See the [qualification log](evidence.md) and [provisioning log](../provision-pinned-rtk-oss/evidence.md) for observed commands and fixture scope.

| Requirement | Implementation and evidence | Remaining acceptance |
| --- | --- | --- |
| 1. Canonical policy | `policies/operational-prompt-hydration.md`, 32 generated targets, three manifests, canonical and inventory tests | Verify effective instruction loading in registered profiles |
| 2. Pinned provisioning | `bootstrap/install-rtk.py`, Linux bootstrap, macOS archive/cache and removal checks, three live Linux host installs and offline repeats | Remaining host and child-job environments, runners and approved images |
| 3. Native integration | Pinned initializer probes, installed OpenCode 1.x handler registration, Codex trust query | Verified native or equivalent runtime paths for each target harness |
| 4. Execution adapter | `control-plane/rtk-opencode.mjs` uses completed results. `rtk-contract.py` verifies rewrite statuses and stdout/stderr boundaries | Legion live Bash allow, deny, rejected ask and one-time approval passed. Qualify remaining adapters |
| 5. Coverage doctor | `control-plane/rtk-doctor.py` reports binary provenance and managed OpenCode and Claude declarations. Read-only probes ran on Legion, OMEN, owner Mac, and the three Ubuntu Claude profiles | Effective settings, trust, loaded handlers, harmless tool calls, inheritance and remote coverage |
| 6. Stack recipes | `rtk_output.py` defines exact Git, TypeScript and Vitest command forms. Real TypeScript, Vitest, and conflicting Git fixtures passed | Package-manager and workspace fixture coverage, remaining stack and unsupported forms |
| 7. Custom filters | No reviewed custom filter in this change | Establish recurring output volume and qualify justified filters, fixtures and trust |
| 8. Exact output | Canonical policy, narrow completed-output eligibility, raw NUL/JSON tests, and live NUL Git byte parity | Broader live byte-sensitive consumers and full corpus |
| 9. Recall | Canonical recall-first rule, verified RTK bypass and `rtk:recover` for retained output | Live Legion child recovered exact bytes. Verify further profiles and recall-first workflow adoption |
| 10. Fallback and disable | Post-execution adapter has no original-command executor. Tests cover missing RTK and disabled output | Live Legion, OMEN, and Ubuntu disabled controls passed. Verify remaining failure paths and profiles |
| 11. Parallel accounting | 30 isolated histories reported one invocation each, private artifact cap verified | The opt-in OpenClaw backend passed an isolated per-job receipt and kill-switch fixture. Verify actual worker and scheduler run ownership |
| 12. Reduce work | On-demand Output Compression guidance covers bounded reads and native symbols | Verify adoption in relevant workflows and cache/task graphs |
| 13. Instruction footprint | Canonical core grew by 243 UTF-8 bytes. Detailed procedures stay on demand | Measure loaded context across harnesses and task types |
| 14. Worker handoffs | Same-project fleet prompts carry bounded numeric observations. Contract tests cover missing and zero Bash counts and exclude transcript fields | Verify recurring live handoffs and approved-provider dispatch |
| 15. CI evidence | Canonical rule and adapter preserve structured invocations and failure metadata | Registered runner verified readiness and a live production RTK summary. Audit other scripts and resolve scheduled caller pins and GitHub artifact quota |
| 16. Observability | Local receipt includes artifact provenance and policy digest. A live Legion export reported bytes, latency, and provider usage | Production Claude receipts reached a registered runner’s Actions summary. Verify Langfuse reporting and remaining routes |
| 17. Denominator | Pinned `gain --all --format json` validated for isolated histories. Live OpenCode export counted one eligible command with no missing receipts | The historical 826-record Ubuntu archive lacked observations. The first scheduled pilot observed 31 exact or unqualified payloads. Backend trace attributes the pilot to Claude DeepSeek. Establish eligible coverage in scheduled runs |
| 18. Parity and benefit | `rtk:verify` plus OpenCode callback tests. Presentation fixture measured 3,890 to 89 bytes | Complete Golden Paths, verify permission scopes and run repeated paired model tasks |
| 19. Rollout and rollback | Installer activation removal checked. Explicit-revision source preflight passed earlier | Default activation verified on Legion and OMEN OpenCode and owner Mac Claude. Ubuntu default OpenCode later passed and remains enabled. Mac OpenCode staged activation rolled back. The isolated approved route exposed HTTP 401. Complete per-profile rollout |
| 20. Maintenance | Existing scheduler and OpenSpec follow-ups. Hosted control-plane CI verifies the pinned release, completed-output callback, final-match regression, and adapter-owned recovery. The existing loop includes RTK reviews, and the 1.3.0 candidate is tracked separately | Complete candidate profile canaries and verify the review process in recurring runs |

## Profile and host evidence

| Target | Observed state | Outstanding check |
| --- | --- | --- |
| Local macOS arm64 | Artifact provenance, user installation, and local shell PATH verified | Owner Claude live profile loading verified. Check other profile and service PATH coverage |
| Codex | Two raw live calls. PreToolUse hook untrusted in the canary. Installed PostToolUse outcome cannot replace tool output | Qualify a supported output boundary with original-command authorization |
| Owner Mac Claude | Default post-execution hook verified on the subscription. Process-scoped canaries verified allow, paired deny, and interactive ask approval and rejection with RTK enabled and disabled | Default profile passed live private recovery on bundle `9ee825b9`. Expand the command corpus |
| Claude 1, 2, 3 | Ubuntu profile directories reached. Each reports logged out, with verified RTK OSS installed and the managed post-execution hook unconfigured | Restore direct subscription readiness and run separate model-issued canaries |
| Gemini | Ubuntu alias routes to Antigravity 1.5.20. An isolated native install appeared in the real plugin list | Earlier readiness hit quota. The configured Carbon route now fails model validation and is absent from the installed model list. Verify readiness on the approved route, native authorization, and exact output |
| OpenCode | Local 1.19.4 handler loaded. Legion and OMEN 1.19.5 each completed one filtered model-issued command on the approved route | Repeated pairs, default worker integration and remaining profiles. Legion disabled control, scoped Bash allow and deny, and one-time approval passed. Legion, OMEN, and Ubuntu now have verified default-profile activation. Verify the remaining profiles |
| Thirty DeepSeek workers | Isolated database fixture covered 30 invocations. Three local runner registrations verified separately. Paperclip and organization inventory access unavailable | All eight DeepSeek-primary gateway profiles passed via the preserved Claude DeepSeek route. Resolve and verify the separate 30 OpenCode lanes |
| Isolated swarm worker | Shell denied by current launcher permissions | Preserve the existing permission scope |
| OpenClaw | Isolated live OpenCode receipt verified. Production 1.0.2 verified model-issued Claude DeepSeek recovery and CI counters after alignment of the legacy backend source | Verify remaining gateway routes, worker profiles and recurring dispatch |
| OpenCode subagents | Live isolated Legion child filtered exact ripgrep output and recovered raw bytes | Verify remaining registered child paths |
| Paperclip and scheduled jobs | Runtime interception unverified. Registered Ubuntu jobs verified readiness and production-gateway RTK summary publication. Scheduled projectsites.dev pilot wrote a Claude adapter receipt with 31 observed payloads and zero confirmed eligible commands. Four other callers retain the earlier pin | Resolve actual launch paths and check inheritance |
| Legion, OMEN and Ubuntu Proxmox | Verified host binary, SSH PATH, and repeated CLI contract. Ubuntu runner, OpenClaw, and Paperclip main-process PATH resolves RTK | Check child job and profile interception |
| Zen and self-hosted runners | Zen still times out during SSH banner exchange. Registered Ubuntu jobs verified RTK 1.2.1 and live gateway counters | Revalidate Zen access and verify remaining runner profiles and artifact delivery |
| Daytona and E2B | Repository points to a Paperclip Daytona provider and a multi-driver sandbox bridge. The fleet manifest and Ubuntu fleet config expose no registered burst image or profile | Obtain the Paperclip or bridge registry’s approved live target identifiers and verify those environments |
