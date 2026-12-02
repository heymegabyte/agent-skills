# RTK rollout acceptance

This audit tracks observed coverage and remaining acceptance across the registered surfaces. See the [qualification log](evidence.md) and [provisioning log](../provision-pinned-rtk-oss/evidence.md) for observed commands and fixture scope.

| Requirement | Implementation and evidence | Remaining acceptance |
| --- | --- | --- |
| 1. Canonical policy | `policies/operational-prompt-hydration.md`, 32 generated targets, three manifests, canonical and inventory tests | Verify effective instruction loading in registered profiles |
| 2. Pinned provisioning | `bootstrap/install-rtk.py`, Linux bootstrap, macOS archive/cache and removal checks, three live Linux host installs and offline repeats. All three Ubuntu Proxmox runner listeners passed local executable contracts using their actual UID, PATH, and work directory | Remaining host and child-job environments and approved images. Actual promoted workflow job evidence covers runner 03 |
| 3. Native integration | Pinned initializer probes, installed OpenCode 1.x handler registration, Codex trust query | Verified native or equivalent runtime paths for each target harness |
| 4. Execution adapter | `control-plane/rtk-opencode.mjs` uses completed results. `rtk-contract.py` verifies rewrite statuses and stdout/stderr boundaries | Legion live Bash allow, deny, rejected ask and one-time approval passed. Qualify remaining adapters |
| 5. Coverage doctor | `control-plane/rtk-doctor.py` reports binary provenance and managed OpenCode and Claude declarations. The optional OpenCode runtime probe reports the resolved Bash rule and known plugin references. The Codex version probe reports the known unsupported boundary on Mac 0.172.0 and Ubuntu 0.160.1. Those probes provide configuration or version evidence. The opt-in Codex prompt check rendered on Mac and timed out in the default Ubuntu profile at `4e964b96`, with no probe processes remaining. This adds local startup evidence without a model turn. Strict binary, declaration, and bundle-byte checks passed on Legion, OMEN, Ubuntu OpenCode, and owner Mac Claude. All three Ubuntu Claude profiles passed strict declaration and pinned-binary readback after shared activation | Effective settings, trust, loaded handlers, harmless tool calls, inheritance and remote coverage |
| 6. Stack recipes | `rtk_output.py` defines exact Git, TypeScript and Vitest command forms. Real TypeScript, Vitest, and conflicting Git fixtures passed. Nx and mise command-wrapper fixtures passed | Local and hosted pnpm fixtures preserved TypeScript output and status. Ubuntu native OpenCode preserved exit 1 and all diagnostics in live calls for both forms. Mac OpenCode also verified byte-exact ESLint JSON and warning-budget failure. It also verified live Vitest success filtering and raw assertion failure. Verify the remaining stack and unsupported forms |
| 7. Custom filters | Four-host audit found zero direct calls to the five candidate tool families in 174 standalone Bash records and 100 lexed compound records. The trust doctor detected absent, untrusted, trusted and edited fixture states on OSS 1.2.1 and 1.3.0 | Attribute the remaining compound and unqualified output. The 96,433 bytes classified as other across 24 retained commands lack a safe per-family filter attribution |
| 8. Exact output | Canonical policy, narrow completed-output eligibility, raw NUL/JSON tests, and live NUL Git byte parity | Broader live byte-sensitive consumers and full corpus |
| 9. Recall | Canonical recall-first rule, verified RTK bypass and `rtk:recover` for retained output | Live Legion child recovered exact bytes. Verify further profiles and recall-first workflow adoption |
| 10. Fallback and disable | Post-execution adapter has no original-command executor. Tests cover missing RTK and disabled output | Live Legion, OMEN, and Ubuntu disabled controls passed. Mac OpenCode preserved exact output and one execution after a process-scoped filter failure. Verify remaining paths and profiles |
| 11. Parallel accounting | Thirty fixture lanes recovered exact output in separate stores and denied all 870 foreign reads. Separate histories reported one invocation each. Two overlapping daemon OpenCode sessions verified independent recovery. The telemetry journal CI retained all 60 paired records from 30 concurrent writers and rolled back an interrupted transaction. | Verify active Paperclip worker and scheduled-run isolation at production scale. |
| 12. Reduce work | On-demand Output Compression guidance covers bounded reads and native symbols | Verify adoption in relevant workflows and cache/task graphs |
| 13. Instruction footprint | All 32 generated text entry points grew by 243 UTF-8 bytes each. Detailed procedures stay on demand | Codex, Claude, and OpenCode measured startup and one bounded reference task each. Measure remaining harnesses and task types |
| 14. Worker handoffs | Same-project fleet prompts carry bounded numeric observations. Contract tests cover missing and zero Bash counts and exclude transcript fields | Verify recurring live handoffs and approved-provider dispatch |
| 15. CI evidence | Structured outputs and failure metadata passed local and hosted contracts. Three promoted callers passed manually through completion with filtered evidence. The last observed scheduled runs used `941069bc` on runners 01 and 03. Each retained readiness, run, and summary artifacts. The saved doctor JSON for all three reports RTK OSS 1.2.1 installed. Each attempted native Codex and reported one deadline and four rate limits, then exited through the DeepSeek HTTP fallback with zero RTK receipts and missing completion evidence. | Verify eligible scheduled Bash, structured completion, and artifact delivery on each active caller revision. The current GitLink and ProjectSites pins have manual evidence. |
| 16. Observability | Gateway 1.0.28 retained a matching two-stream journal pair from the active Claude DeepSeek route, with private diagnostics excluded and exact callback recovery verified. Its delivery receipt independently recorded HTTP 200 and OTLP acceptance. Scoped staged OpenCode and fresh Paperclip MCP canaries also joined their live journal rows. The installed fleet status reported 500 retained rows and the imported snapshot marker. The fleet report and aggregate distinguish missing counters from observed zero. At `e410dfa1`, replay through the exporter, receipt sanitizer, and aggregate preserved five real Ubuntu OpenCode provider steps and zero missing usage records. Production gateway trace `c547b6e6e5b7460dda25838d8d3f1306` joined the SQLite receipts to a readback from Langfuse US Cloud with matching counters and private fields excluded. The Ubuntu singleton writer uses the same Cloud endpoint and writes to SQLite without configured cloud credentials. The 1.0.31 native Codex GitLink run `46806149244` exported six explicit-command estimate counters. The canonical artifact and US Langfuse Cloud Observation `e20f6e69a1ea403e` matched the local receipt. The persistent Ubuntu Codex graph gateway exported one eligible command among 17 native completions. US Langfuse Cloud observation `4563d818860dbc85` matched six command counts and five provider usage values. [Graph delivery evidence](../export-graph-codex-rtk-cloud-counters/proposal.md#persistent-runtime-and-scheduled-collection). | The production gateway Cloud path is verified. Wait for the remaining SSH-owned legacy connection to drain before running final JSONL reconciliation. Verify remaining routes and provider usage. |
| 17. Denominator | Pinned `gain --all --format json` validated for isolated histories. Live OpenCode export counted one eligible command with no missing receipts | Eight of 844 retained terminal Ubuntu runs had adapter receipts, two had backend-only Bash evidence, and 834 had no Bash observations. All six confirmed eligible commands were filtered in the retained sample. The scheduled pilot observed 31 exact or unqualified payloads, and the disposable wrapper run verified one filtered command and report finalization. A four-host native sample found 58 eligible and 90 unknown Bash records. Unqualified output was mostly labelled other. The `--fleet-record` reader independently identified two eligible commands on production GitLink run `46822776369`, with one explicit and one raw. It excluded six exact-output commands and one unknown. Verify eligible coverage on the scheduled callers |
| 18. Parity and benefit | `rtk:verify` plus OpenCode callback tests. Presentation fixture measured 3,890 to 89 bytes | Counterbalanced Mac Opus pairs and one Ubuntu DeepSeek pair saved roughly 33–34% versus the native persisted preview. Four matched Mac Sonnet turns all completed with the correct marker. Filtered turns reduced tool payload by 94.6%, recovered exact callback bytes, and took longer than the raw turns. Native usage and cache counters are in the evidence log. Legion and OMEN live tests covered JSON, Git conflicts, Unicode recovery, no-match status, and a byte-exact TypeScript failure. Mac Claude also passed live Git status filtering and byte-exact porcelain persistence. The [repeatable paired Sonnet evaluation](../evaluate-rtk-paired-workloads/proposal.md) passed output parity in all 24 turns. Exact-answer completion was 10/12 filtered and 12/12 raw, with 1,371 versus 27,149 tool bytes. Remaining Golden Paths and paired routes are open |
| 19. Rollout and rollback | Official 1.2.1 and 1.3.0 staged, activated, and rolled back offline in a disposable Ubuntu prefix. Four default OpenCode profiles use receipt-family bundle `2dac904b`, which retains targeted recovery. The owner Mac Claude profile uses hook bundle `2dac904b`. Ubuntu subscription declarations are synchronized. Gateway 1.0.28 activated with a retained paired rollback, and the legacy JSONL archive and spools are preserved during the journal transition. | Verify direct Ubuntu subscriptions after login, Zen access, remaining child profiles, and active worker coverage. |
| 20. Maintenance | Hosted CI tests the pinned release and optional digest-pinned 1.3.0 candidate. Native contract execution and live candidate scope are recorded separately. The existing loop retains its RTK reviews. | Verify actual recurring review execution and scheduled caller uptake. |

## Profile and host evidence

| Target | Observed state | Outstanding check |
| --- | --- | --- |
| Local macOS arm64 | Artifact provenance, user installation, and local shell PATH verified | Owner Claude and OpenCode default hooks passed live canaries. Check other profile and service PATH coverage |
| Codex | Owner Mac verified explicit filtering, structured bypass, no-match exit parity, and exact recovery. On Ubuntu, a disposable scheduler completed a native Codex turn on the approved subscription, with graph and Context Mode results plus explicit RTK search and omitted-line recall. An independent fixture check recovered the full 16,152 bytes. [Scheduler evidence](../qualify-scheduled-codex-combined-context/evidence.md) | Registered Ubuntu runners 01, 02 and 03 verified provider-backed full recall of 12,555 bytes per job. The persistent Ubuntu graph gateway also selected the combined profile and passed its scheduler canary. Automatic interception still requires original-command authorization and a complete output boundary. |
| Owner Mac Claude | The authenticated Claude Code 2.1.197 subscription uses bundle `2dac904b`. Default profile verified exact Git output, and live persisted-output filtering and recovery passed on earlier qualified revisions. Scope-specific allow, deny, and ask controls passed. The same installed hook passed a process-scoped 1.3.0 candidate canary. | Expand paired workload evidence and the eligible command corpus. |
| Claude 1, 2, 3 | Each Ubuntu alias resolves the shared `2dac904b` declaration and pinned executable. A synthetic event verified the installed hook and preserved the yield-to-gateway guard. Fresh isolated `CLAUDE_CONFIG_DIR` probes found all three direct accounts signed out, with the managed Bash hook present and the profile instruction symlinks resolving canonical policy 1.5.0. | Restore the existing direct subscription sessions and verify a model-issued eligible command per account. |
| Gemini | The active Ubuntu general gateway selects Hydrogen High and passed a tool-free native canary. The Ubuntu sandboxed ACP canary completed the guarded graph query, Context Mode statistics, and explicit RTK search and recall. Native recall restored 13,391 bytes exactly. See [combined canary evidence](../verify-unified-context-rollout/evidence.md#ubuntu-gemini-sandboxed-three-tool-canary). Mac Antigravity 1.5.22 completed one sandboxed explicit RTK search with a workspace-local copy of the pinned binary. The terminal returned exit zero and the run-scoped RTK database recorded exactly one command. A second sandboxed fixture recovered all 12,392 bytes from native recall with explicit filename formatting. The Mac sandbox refused the ordinary PATH executable. On Ubuntu, an invocation-only allow rule verified filtering and byte-exact recovery for the same workspace-local fixture. Changing one search argument triggered headless denial and yielded no accounting row. See [route qualification](../restore-generic-gemini-route/evidence.md) | Verify original-command permission parity for automatic rewriting, automatic interception, and separate Paperclip Gemini-local profile rollout |
| OpenCode | Mac, Ubuntu, Legion, and OMEN default native profiles use `2dac904b`. Fresh model turns through all four installed launchers each issued a single eligible search and emitted a filtered receipt without inline plugins or permission overrides. Targeted recovery was verified earlier on `2d68207d` against retained live artifacts. On `53b3bc51` each also verified exact Git on 1.2.1 and a process-scoped 1.3.0 candidate. Ubuntu uses direct DeepSeek Chat. Mac, Legion, and OMEN use LiteLLM DeepSeek Flash. | Verify remaining worker profiles. Ubuntu native LiteLLM Flash remains unverified after HTTP 401. |
| OMEN scheduled OpenCode graph profile | The persistent scheduler completed fresh canary `221c2514-a121-4428-a28f-a15c1f55521f` through LiteLLM DeepSeek V4 Pro. One eligible Bash query presented 1,506 of 22,323 bytes. The installed Mac collector submitted it and US Langfuse Cloud observation `6102e80001767123` matched all counters and provenance | Verify recurring production workloads at this scope. This canary covers one profile. See [OMEN Cloud telemetry](../enable-omen-graph-rtk-cloud-telemetry/proposal.md#verify-a-fresh-scheduler-receipt-in-cloud) |
| Idle Paperclip OpenCode registration | Retained heartbeat `60ac70f1-3e9f-4b6c-9a21-a93eb86b99e2` had ten successful native Bash events with RTK metadata. The hook classified six as exact and four as unqualified, preserving all 8,774 observed bytes. The route was LiteLLM DeepSeek V4 Pro. See [registration readback](../verify-unified-context-rollout/evidence.md#idle-paperclip-opencode-profile-evidence) | Verify an eligible query that presents filtered output through the actual registration |
| Thirty DeepSeek workers | The Dec 2 authenticated Paperclip operator read confirmed 42 OpenCode-local registrations, of which 40 were paused and two idle, within 84 company registrations. Across 71 digest-verified historical logs spanning 29 registrations, all 254 Bash callbacks had receipts and zero were eligible. One idle profile deliberately denies tool use and the other has assigned work, including MEG-1415, which the operator still reported blocked. [Inventory and log evidence](#seven-day-paperclip-opencode-readback). In the separate 30-registration candidate roster, 20 matched published policy bytes, nine were staged only, and one had no projection receipt. [Placement and policy evidence](../project-opencode-registration-context/evidence.md#candidate-policy-coverage-by-placement) | Verify 30 active production OpenCode lanes with observed eligible results while preserving ownership, pauses, and permissions. |
| Isolated swarm worker | Shell denied by current launcher permissions | Preserve the existing permission scope |
| OpenClaw | Live gateway 1.0.35 at `ef95f310` reports the same 35 registered agents and zero degraded plugins. GitLink `46822776369` joined its report, local gateway receipt, and US Langfuse Cloud for explicit RTK eligibility, exact-output counts, collector provenance, estimates, and native provider usage. The earlier 1.0.28 Claude DeepSeek canary reduced 23,050 bytes to 1,282, recovered the full callback output, and joined both private journal rows with one Langfuse US Cloud observation on trace `6d444f3b6821920c17a5a7b5557795ba`. The live agent list has zero strict OpenCode primaries, and the gateway process has none of the three required scoped credential and launch inputs for that route. The preceding 1.0.24 Claude and Paperclip MEG-1369 canaries verified gateway-local and prompt-derived bindings. The prior 1.0.22 bundle verified exact targeted reads and private recovery accounting against retained Claude and OpenCode artifacts. Ordinary Claude DeepSeek and OpenCode both filtered and recovered real Bash results with same-trace sanitized spool receipts. The paired rollback is retained. | Verify remaining registered routes and recurring dispatch with eligible shell work. |
| OpenCode subagents | Live children on installed Legion, Ubuntu, Mac, and OMEN profiles filtered ripgrep output and recovered the original bytes | Verify remaining registered child paths |
| Paperclip and scheduled jobs | Native Codex runs verified explicit search, exact recall, and Cloud delivery. Paperclip MEG-1369 joined its terminal result, compute record and private hook receipt on one run ID. Production caller pins and newer manual Claude DeepSeek evidence are recorded [below](#current-production-wrapper-and-gateway-evidence). | Verify remaining Paperclip profiles and recurring delivery at the current caller pins. As of the Dec 2 post-release check, GitLink’s latest scheduled run was `46866614219` and ProjectSites’ was `46838513425`, both from before promotion. |
| Legion, OMEN and Ubuntu Proxmox | Verified host binary, SSH PATH, and repeated CLI contract. Ubuntu runner, OpenClaw, and Paperclip main-process PATH resolves RTK | Check child job and profile interception |
| Zen and self-hosted runners | Zen’s Access SSH path timed out during banner exchange and its desktop hostname returned Cloudflare Tunnel error 1033 in the earlier check. On Dec 2, Access SSH closed with a WebSocket handshake error, the HTTPS endpoint returned 530, and Ubuntu’s neighbor entry for the LAN endpoint was FAILED with no SSH connection. Registered Ubuntu jobs verified RTK 1.2.1 and live gateway counters | Revalidate Zen access and verify remaining runner profiles and artifact delivery |
| Daytona and E2B | Active Daytona and E2B environments have zero agent assignments. E2B declares a provider template. Daytona declares no image, snapshot, or template. Paperclip has zero custom image templates and no unreleased sandbox leases. Four sandbox assignments are paused across active and archived Cloudflare and archived Daytona | Verify provenance and runtime coverage when an approved image or assigned burst profile is available |

Persisted-output qualification and deployed revisions are recorded in [the Claude OpenSpec change](../qualify-claude-persisted-bash-output/proposal.md). The outstanding remote ingestion dependency is tracked in [the Langfuse restoration change](../restore-rtk-langfuse-ingestion/proposal.md).

Live journal migration, backend activation, and rollback evidence are tracked in [the telemetry rotation change](../preserve-rtk-telemetry-during-rotation/proposal.md).

## Current production wrapper and gateway evidence

| Surface | Verified evidence | Remaining acceptance |
| --- | --- | --- |
| GitLink | Production `d3fa81e7` pins `f9c19947`. Manual Claude DeepSeek run `46909280589` verified filtering, 35,142-byte native artifact recovery, checkpoint completion, and matching US Langfuse Cloud counters | Verify the first recurring event at this pin. See [production evidence](../promote-rtk-gitlink-wrapper/proposal.md#deploy-the-checkpoint-aware-wrapper) |
| ProjectSites | Production `50dd114c` pins `f9c19947`. Manual Claude DeepSeek run `46911246565` recovered 41,892 exact bytes and matched US Langfuse Cloud observation `fb31b7eeafcbf5fc`. First recurring run on the new pin remains pending. See [release evidence](../adopt-rtk-scheduled-projectsites-wrapper/proposal.md#deploy-the-checkpoint-aware-wrapper). |
| Brick Labor | Scheduled run `46844005928` passed on `941069bc` and matched Langfuse Cloud observation `933d1d4f95dc7694`. Its 12 completed shell calls contained zero confirmed eligible commands. | Qualify eligible scheduled work after the production D1 preflight and wrapper rollout. [Brick Labor qualification](../restore-bricklabor-rtk-build-readiness/proposal.md) |
| Megabyte Space | Production `99f5a29` pins `67ce5196`. Manual Claude DeepSeek run `46886785637` filtered one eligible ripgrep result from 28,576 to 1,329 bytes. Full and scoped recovery passed. Langfuse US Cloud observation `cf01e23ed5fddb30` matched the hosted receipt. | Verify the first post-release scheduled run and its eligible command coverage. |
| OpenClaw gateway | Active bundle `c2c853cc` passed the live GitLink canary `46854527833`. The canary verified one explicit eligible shell call and conservative classification of opaque compound commands. The report matched Langfuse Cloud observation `7741a546b42b1283`. | Qualify remaining registered routes and recurring dispatch. [Gateway qualification](../promote-rtk-compound-classifier-gateway/proposal.md) |

## Dec 2 cross-host readback

The owner Mac, Ubuntu, Legion, and OMEN each resolved active RTK OSS 1.2.1, retained a staged executable reporting 1.3.0, and declared OpenCode plugin bundle `2dac904beb6201a098e321c02bbcf4348f7f7dec`. The same fresh native search fixture on each host presented 1,511 of 12,652 bytes and recovered the original bytes exactly through its isolated SQLite store. This readback checks the current executables, declaration, and direct native recall. The per-profile live tool calls above remain the evidence of hook loading and execution.

The current default OpenCode launchers also resolved the RTK plugin in `opencode debug config`: Mac 1.19.4, Ubuntu 1.18.35, and Legion and OMEN 1.19.5. The normal Ubuntu launcher yielded an effective Bash allow rule. Mac, Legion, and OMEN returned an undeclared Bash rule, which does not establish any effective grant. This was read-only configuration evidence; it did not run a model turn or change profile settings.

The three current Ubuntu runner listeners (PIDs `1748`, `1761`, and `1797`) each resolved the 1.2.1 executable with their actual PATH, UID, and working directory. The resolved binary matched the active installation digest. A disposable search fixture independently recovered all 16,392 baseline bytes after presenting 1,953 bytes in each listener context. Scheduled workflow delivery remains a separate acceptance check.

On the owner Mac, the current isolated CLI contract passed 40 checks on each of the active OSS 1.2.1 and staged OSS 1.3.0 executables with real ripgrep, TypeScript, pnpm, mise, and ESLint. The optional Jest path resolved to a command-not-found shim. Both attempted Jest runs timed out in the disposable workspace before yielding Jest results, so this readback adds no Jest coverage. Neither run activated the candidate or changed the installed profile.

A subsequent owner-Mac fixture provisioned the CI-pinned Jest 30.5.2 and linked the actual Node executable inside a disposable tools directory. Both active 1.2.1 and staged 1.3.0 passed the 38-check Jest and ripgrep contract. The Jest cases preserved pass and failure exit codes, the failing assertion diagnostic, and parsed JSON report parity through explicit bypass. The package-manager variants remain covered by the hosted contract. The temporary tools directory was removed and the shared Node and Jest configuration stayed intact.

The same pinned Jest fixture also passed locally through the actual pnpm executable, with Node on an isolated parent PATH and Jest available only in the workspace for package-manager invocations. Both RTK releases preserved parsed JSON and exits 0 and 1 for `pnpm exec jest` and the package script. Direct passing Jest output shrank from 200 to 18 bytes. The direct failing report expanded from 741 to 2,469 bytes on 1.2.1 and 2,472 on 1.3.0 while preserving the assertion message, expected value, and actual value. This fixture therefore shows a presentation benefit for success and an output-volume regression for failure.

Canonical policy 1.5.0 was synchronized from published `2dc99ff4` with the managed-block projector. Readback verified four Mac homes, four Ubuntu homes, two Legion homes, and three OMEN homes. On the three remote hosts, nine existing 1.4.0 blocks were updated and all bytes outside those blocks matched their backups. Backups are retained under each host's private policy backup directory as `rtk-policy-1.4-a36trnui` (Ubuntu), `rtk-policy-1.4-yw8o6quy` (Legion), and `rtk-policy-1.4-un_c8_qn` (OMEN). Legion Claude and Codex and OMEN Codex have instruction files without policy markers. Those homes need first-time managed projection and a fresh runtime loading check.

The canonical projector added the missing blocks on Legion Claude and Codex and OMEN Codex. Each original file remained an exact byte prefix of the projected file. Whole-file backups are retained as `rtk-policy-first-m5v1t9ze` (Legion) and `rtk-policy-first-k7k5jiu6` (OMEN). The readback now reports four of four homes canonical on both hosts. Disposable Codex `debug prompt-input` probes exited zero on both and included the 1.5.0 digest and RTK recall guidance. This verifies Codex local prompt loading. Legion Claude still needs a fresh runtime loading check.

Legion's default Claude Code 2.1.334 reported the existing Claude subscription signed in. Its ordinary launcher successfully completed one exact `rg -nH -- needle fixture.txt` Bash call in a disposable checkout. The default settings had no managed RTK Bash PostToolUse hook and the tool response contained no recovery reference. The reply did not reproduce the managed policy marker revision. This establishes native Claude execution but leaves policy loading and automatic filtering unverified. Qualify the existing Claude adapter in a process-local settings overlay before enabling this additional profile. Acceptance requires an exact byte recovery call, unchanged permissions and credentials, and a reversible default-profile activation.

Legion Claude then passed a process-local canary using the byte-verified `2dac904beb6201a098e321c02bbcf4348f7f7dec` hook bundle and its existing subscription and permissions. The one Bash callback presented 836 of 12,651 bytes, emitted a recovery reference, and recovered all 12,651 callback bytes. Direct ripgrep included one additional final newline. Its reply matched an unprompted checkout instruction marker, proving checkout instruction loading. The same hook was added to the default profile, with all unrelated parsed settings unchanged and rollback snapshot `claude-rtk-rollback-ynirzzti`. A subsequent ordinary launcher run again emitted a recovery reference and recovered the full callback. The opt-in observation was subsequently located in the hook’s private profile-root journal, alongside the session-local recovery store. Its 0600 row recorded 12,651 raw and 839 presented bytes; the RTK version and 1.5.0 policy digest were supplied through the canary environment. A fresh ordinary Claude turn in an otherwise empty checkout, with tools disabled, correctly named Context Mode for substantial evidence and Codebase Memory for relationships. This tested the distinctive global 1.5.0 guidance without relying on the managed HTML marker in the answer.

OMEN Claude Code 2.1.318 used its existing authenticated subscription and had no managed Bash RTK hook before this check. Its process-local overlay filtered one Bash callback from 12,651 to 836 bytes and recovered the entire callback. The byte-verified `2dac904b` hook was then added to the standard profile. All existing parsed setting values matched after excluding the added hook and rollback snapshot `claude-rtk-rollback-ioo7nrex` retains the original. The normal launcher produced one filtered receipt (12,651 to 839 bytes) with the opt-in canary receipt environment, one recovery reference and exact callback recovery. Direct shell output again had one extra final newline. A fresh no-tools Claude turn separately named both tool assignments specific to global policy 1.5.0.

The active Legion and OMEN Claude hooks passed independent denial canaries. Each ordinary Claude launcher requested the original `touch rtk-deny-fixture` once under a disposable exact-command deny rule. Both emitted a structured permission denial and tool error, left the fixture absent, and emitted no RTK recovery reference. Both default settings files remained byte-identical. This verifies that the installed hook does not run the denied command or manufacture filtered output for it.

With the managed hooks installed and `RTK_DISABLED=1` scoped to one process, Legion and OMEN Claude each completed one ordinary Bash search and returned the full 12,651-byte callback. Direct ripgrep stdout included one extra final newline. Neither run added a journal row or session recovery store, even with receipt observation requested. Both default settings files remained byte-identical. This verifies the local kill switch without changing the installed profile.

A rollback rehearsal used disposable copies of the live Legion and OMEN Claude settings and the actual saved originals. Each restored the original settings byte-for-byte with its saved file mode, then restored the current settings byte-for-byte. Parsing the live configuration minus the single managed RTK hook resolved to the backed-up original on both hosts. No active settings file was changed during rehearsal.

The standard Claude launchers on Legion and OMEN each executed one `rg --json needle fixture.txt` call with the active RTK hook. The tool returned five parseable records with two matches on each host. The records equaled a direct ripgrep run after dropping independently measured wall-clock fields. Each hook recorded one exact-output receipt and emitted no recovery reference. The installed settings stayed byte-identical. This verifies the machine-readable JSON exception on both new default profiles.

The only unpaused Paperclip OpenCode qualification registration completed heartbeat `39878b5c-44a1-44b7-a582-bf2944b71ec0` with exit zero. Its live process was native OpenCode and its terminal stdout retained step-start, text, and step-finish records, with no Bash tool event or RTK recovery reference. A read-only resolved configuration query through its current registered wrapper reported Bash allow and the managed RTK plugin reference. This supersedes the earlier deny observation for this single registration and makes a harmless model-issued Bash canary possible under the current scope. The remaining 30 DeepSeek OpenCode registrations were paused. No agent, permission, or schedule was changed.

A second native Paperclip OpenCode heartbeat, `b46219e0-f737-476b-ae5c-bf483fb157db`, also succeeded without recorded Bash or RTK evidence. Two disposable checkout canaries invoked the same registered wrapper and `deepseek/deepseek-chat` model directly. Both completed without a Bash tool event, even when the second prompt made a search result the only source of its requested answer. Resolved config still declared Bash allow, RTK plugin, and model tool calls. Neither direct canary modified agent settings, routes, schedules, credentials, or worker state. End-to-end shell qualification needs a completed native Bash event on this exact registration.

The registered OpenCode wrapper resolves the direct DeepSeek API host through the OpenAI-compatible provider package with model tool calls enabled. Its effective primary `build` agent separately resolves wildcard Bash allow and no Bash tool disable. Both retained native heartbeat streams ended with provider reason `stop` and token counters after a text event, with no tool-use record. These checks distinguish configured tool access from the native execution evidence that is still missing. The profile and provider route were left intact.

A cohort-specific readback counted 30 paused DeepSeek OpenCode registrations: 23 LiteLLM Pro, six LiteLLM Flash and one direct DeepSeek Chat. Fifteen reference active environments, nine reference archived environments, and six have no default environment assignment. Twenty paused registrations have executable wrapper paths on Ubuntu; ten need their own host or sandbox context. Among the 20, 13 declare an explicit Bash deny in the wrapper, 15 contain a wildcard deny, and 14 carry a `--pure` literal. These are static declarations, so delegated and unknown effective permissions remain to be verified. The unpaused qualification worker was excluded, and no paused worker was launched or reassigned.

The ten paused registrations whose wrappers were unavailable on Ubuntu resolve to seven archived SSH registrations and three sandbox registrations. Six of the SSH commands were executable on OMEN and one on Legion. Five source wrappers delegate to a native OpenCode launcher and two are fixture entry points. The three sandbox registrations have no absolute wrapper path, retained image template, or current lease. One targets an active Cloudflare environment, and two target archived Cloudflare and Daytona environments. This closes wrapper availability inspection for all seven SSH registrations. Native execution remains unverified for those paused workers and for the three sandbox registrations.

All three paused sandbox registrations were checked against retained state. The active and archived Cloudflare environments have a configured named-session identifier, with reuse disabled and no lease history, image, snapshot, or template. The archived Daytona registration has no configured session, snapshot, image, or lease. Each registration has one retained heartbeat, with no native session identifier, RTK observation, or recovery reference. The Cloudflare names are configuration only. A previously initialized sandbox runtime cannot be verified from these records, and no paused agent or sandbox was started by this check.

The production gateway collector replayed retained native command completions
for ProjectSites `46832711556`, GitLink `46831800797`, and Brick Labor
`46825518139`. Every classification matched the authoritative receipt.
ProjectSites and Brick Labor each had two unknown completions. Their compound
commands starting with `cat` each reached 65,536 rendered bytes. Their
compound commands starting with `git` rendered 5,375 and 5,896 bytes
respectively. GitLink's run had no unknown completions. These are rendered
sizes from the native event, with the original size beyond its cap unknown.
The leading command and shell shape do not establish eligibility. The
on-demand output guide now directs readers to bounded independent reads.

The read-only `rtk:metrics --codex-session-file` audit reproduces that replay.
The candidate matched all three Ubuntu native receipts in place. Its CLI
regression covers successful filtering, exact output, nonzero status, malformed
items, UTF-8 rendered bytes, missing output, and private values excluded from
the export. The gateway's existing stdin receipt shape remains unchanged.

A rolling 24-hour audit on Ubuntu matched all eight available Codex receipts
with unique retained transcripts. It counted 58 command completions, with
eight explicit eligible, eight raw eligible, 37 exact, and five unknown.
Three unclassified calls beginning with `cat` accounted for 139,393 rendered
bytes. Two beginning with `git` accounted for 11,271. The fleet launch prompt
now tells agents to read relevant line ranges separately and preserve
complete exact evidence. Verify behavior in later provider-backed runs before
claiming a workload reduction.

Fleet completion reports preserve optional observed and expected integer exit
codes. Historical string-only reports remain readable. The local fleet
integration fixture reported exit 7 with status passed and verified that
the wrapper rendered it as failed and kept the remote commit unchanged.
The paired intentional exit-7 check published its controlled commit and
preserved both codes in JSON and Markdown. These fixtures used temporary
local Git remotes.

An owner-Mac OpenCode 1.19.4 canary verified child denial on the normal
`litellm/deepseek-flash` launcher and installed `2dac904b` plugin. A
disposable project scoped the literal Bash denial to the child and denied
parent Bash. The parent used Task once and Bash zero times. The retained
child session confirmed the LiteLLM DeepSeek Flash route, one attempt of the
exact command, and one native permission error. The sentinel and recovery
files were absent. The disposable project was removed.

Separate authenticated loopback OpenCode 1.19.4 servers on the same host
and DeepSeek route exercised the native child ask path. Each server queued
one permission request owned by the child session for the exact command.
Before either reply, the sentinel and recovery artifacts were absent.
Reject produced an error and left the sentinel absent. A one-time reply
completed one child Bash command and created the sentinel. The parent
only delegated, both permission queues drained, and both servers and
disposable checkouts were removed. Other registered child profiles remain
outside these permission canaries.

ProjectSites scheduled run `46838513425` retained a failed long-line
recall check with structured exit 1 and an unpublished result commit.
The real ripgrep contract now exercises single-file `-nH` recall with
80- and 81-byte ASCII source lines and a marker at the tail of a middle
line. Both staged versions reproduced equality at 80 bytes and lost the
marker at 81. The exact bypass matched raw stdout, stderr, exit status,
and the marker at both widths.

The Ubuntu x64 station reproduced the 80/81-byte boundary with both actual
executables verified against the cached OSS archives. The scheduled report
also records RTK searches invoked inside its compound shell and Python
checks. Its ten native tracking entries and its standalone command counts
therefore have different units. A separate single-file `rg -n` fixture
found filename prefixes in recall even at 80 bytes on both versions.
The contract now covers that shape alongside `-nH`, and both flag forms
retain exact bypass parity.

The retained Codex audit also reports top-level shell-shape counts without
changing the gateway counter schema. Replays matched every existing command
classification on three Ubuntu runs. The scheduled ProjectSites run
`46838513425` had 18 shell-syntax completions and one standalone completion.
The structured-exit manual runs had eight of 13 and seven of 12 shell-syntax
completions. This is a conservative metacharacter indicator and supplies
no nested invocation or eligibility claim.

A follow-up on five live Codex reports found three unclassified commands
beginning with Git that returned 24,478, 65,536, and 65,536 rendered
bytes. Private native metadata shows that all three also concatenated
whole files with `cat`. The two cap-sized results came from ProjectSites
manual run `46837601096` and scheduled run `46838513425`. A leading
executable is insufficient to attribute those bytes to Git. The fleet
prompt now separates instruction reads from Git inspection. These
observations use different tasks and establish no causal savings.

One signed-in Mac Sonnet turn on Claude Code 2.1.197 loaded the staged
RTK-compatible Context Mode 2.2.4 plugin through the existing RTK
launcher. A single eligible Bash search generated 21,012 raw bytes and
returned a valid RTK recovery reference. Independent ripgrep output
matched the recovered native callback at Claude's trailing-newline
boundary. The same turn called the plugin's native `ctx_stats` tool
exactly once and received a successful result. The requested final
answer matched, and the installed settings bytes were unchanged.
This qualifies the two tool paths together in a temporary profile.

The scheduled ProjectSites run 46838513425 failed its exact-byte check after native ripgrep recall omitted a middle marker. The shared fleet prompt now calls for the raw path on the original invocation when evidence must be byte-exact or machine-consumed, while retaining recall-first guidance for diagnostic recovery. The fleet prompt regression covers the explicit bypass direction. A fresh Ubuntu probe captured 33,656 bytes of wide ripgrep results through bypass, including the middle marker. Independent direct ripgrep matched stdout, stderr, and exit status. Scheduled success still requires a fresh run from a caller pinned to the revised wrapper.

The Codex command collector now leaves compound shell completions unclassified
when an exact-output flag or one explicit bypass cannot establish the behavior
of the whole shell item. A replay of the private ProjectSites
46843152940 transcript on Ubuntu retained 11 completions, one explicit
eligible command, and one raw eligible command. Six previously exact
classifications moved to unknown. The standalone exact command remained
exact. The published historical receipt still reflects the classifier
that ran at the time.

Three additional Ubuntu transcript replays compared the classifier immediately
before and after `edce0528`. The failed ProjectSites schedule 46838513425
kept 19 completions, zero confirmed eligible commands, and one failed or
declined completion. Exact fell from 15 to one and unknown rose from three
to 17. The successful ProjectSites dispatch 46837601096 and GitLink dispatch
46836754530 each retained one explicit and one raw eligible command and two
failed or declined completions. Each moved six classifications from exact to
unknown. These are offline replays of retained evidence. The historical
GitHub artifacts and Cloud observations contain the original counts.

The installed owner-Mac OpenCode 1.19.4 profile also passed the process-scoped
kill-switch canary through the ordinary LiteLLM DeepSeek Flash launcher.
The two native sessions each completed the same literal Bash search once at
exit zero. With `RTK_DISABLED=1`, the installed profile supplied no
presentation hook or RTK receipt, and the saved output matched an independent
13,752-byte direct capture. With filtering enabled, the receipt recorded
13,752 raw bytes and 971 presented bytes. The canonical recovery command
returned all 13,752 bytes exactly. The installed configuration digest was
identical during verification and the disposable project directories were removed.

Two concurrent owner-Mac OpenCode 1.19.4 runs exercised the installed profile
through its ordinary LiteLLM DeepSeek Flash launcher. Each run executed one
read-only Bash search with a distinct fixture marker and completed at exit
zero. Both receipts recorded 12,672 raw bytes and 905 presented bytes. Each
reference resolved to a different private store and session, and both
recoveries matched their independent direct captures byte for byte. Both
cross-store recovery attempts returned exit one and no stdout. This verifies
two concurrent lanes on the installed profile.

The coverage doctor can now consume a selected retained OpenCode session
tree through the existing bounded, read-only collector. On the owner Mac,
its binary provenance check and retained-session probe confirmed one
filtered command in each of the two actual paired-workload filtered turns.
The two raw controls each had one native Bash event and no filtered
receipt. Their probe exited 1, while both filtered probes exited 0.
The output omitted the session ID and command text.

The same retained-session doctor at `b63ebc15` passed on Ubuntu, Legion,
and OMEN. Each host checked its local archive against the executable
reporting RTK OSS 1.2.1 and scanned one selected native OpenCode session
tree. Each tree contained one Bash event, one filtered command, and no
missing receipts. The checks used a temporary copy of the published
doctor, issued no model calls, and removed the copies afterward.

The doctor also checks one retained Claude run with the existing bounded
observations reader. Ubuntu verification of archived runs 46552545746 and
46550296900 reported one filtered payload each, with 12 and four completed
payloads respectively. The first run retained one native Bash failure.
Both recorded OSS 1.2.1 and the matching historical policy digest.
The probe issued no model calls and returned only aggregate counts and
observed provenance.

The doctor now checks explicit RTK use in one private Codex session with a
32 MiB read limit. Ubuntu audit of manual run 46847594041 found 29 native
completions, one explicit eligible command and one raw eligible command.
The doctor exited 0. Scheduled run 46838513425 had zero explicit eligible
commands and the doctor exited 1. Neither probe invoked a model.

The current offline classifier found four exact completions in the manual
run, whereas the hosted and Langfuse Cloud records retained eight. The
running Ubuntu gateway's managed `ef95f310` metrics source still uses the
earlier rule based on the bypass prefix. Updating both workflow pins did
not update the separately deployed gateway classifier. The hosted receipt
continues to document the deployed behavior. Gateway promotion and a
targeted acceptance run are required for the corrected live counts.

### Explicit RTK in a sandboxed Hydrogen High turn

Mac Antigravity 1.5.22 reported a completed terminal event with exit 127
and `operation not permitted` when invoking the ordinary PATH RTK
executable. A separate disposable project staged the exact installed
binary alongside a synthetic 200-line search fixture. With the standard
sandbox enabled, Hydrogen High invoked `./rtk rg` once and returned the
requested marker. The native terminal event reported exit zero and a
2,303-byte payload including terminal framing. The isolated RTK
accounting database recorded one tracked command, with estimates of
6,273 input and 538 output tokens and a recorded time of 19 ms. These
are RTK estimates. The terminal output contained no recall reference.
The probe left global settings, model routing, and permissions intact.

The isolated SQLite recall canary used the same sandbox and a 250-line
synthetic fixture. The first live `grep -n` result emitted a recall hint
and retained all 250 lines with filename prefixes. Plain single-file
`grep -n` omitted those prefixes. An independent local comparison confirmed
that the extra bytes were the filename prefixes.

The live repeat with explicit `grep -Hn` produced one successful terminal
call, a 1,462-byte terminal payload including framing, and a native recall
hint. The private fixture was removed before recall. `rtk recall --full`
returned all 12,392 bytes, matching independent direct `grep -Hn` output
byte for byte. No global configuration or permissions were changed.

### Linux recall contract readback

Ubuntu, OMEN, and Legion each ran the exact `58d49f8b` contract source
against their installed RTK 1.2.1 binary in a disposable checkout. All 36
checks passed on every host. Each recall fixture presented 1,061 bytes
and recovered 9,892 bytes, matching independent `grep -Hn` byte for byte.
All three aggregate exports passed. The source and report directories
were removed after verification.

Ubuntu Antigravity 1.5.22 returned the expected final marker in a
sandboxed Hydrogen High turn without tools. Two workspace-local RTK
attempts on the same route yielded no completed terminal event or
verified recall. The Linux contract checks therefore establish CLI
parity, and the Ubuntu Antigravity terminal path remains unverified.

### Ubuntu Gemini headless command authorization

On Ubuntu Antigravity 1.5.22, the Hydrogen High headless terminal call for
the workspace-local RTK search requested command permission. The CLI
auto-denied it, emitted a terminal error, and created no accounting
database. A separate control prompt requesting plain `printf` timed out
before emitting a terminal event.

The matching probe used `--settings` to allow only the literal
`./rtk grep -Hn forestRtkMarker fixture.txt` for that invocation.
The sandbox remained enabled. The CLI logged one completed terminal
event at exit zero with a 1,462-byte payload, and the provider returned
the exact completion marker. The isolated RTK database reported one
tracked command and estimated 3,098 input and 328 output tokens.
No persistent rule was added. This qualifies explicit use under a narrow
headless grant. Automatic rewriting remains open.

A subsequent Ubuntu turn used the same invocation-only allow rule and
a private SQLite recall directory. It completed one permitted Bash search
at exit zero, returned the requested completion marker, and emitted a
recall reference in its 1,462-byte terminal payload. After fixture
removal, native recall returned all 12,392 bytes across 250 lines,
matching independent `grep -Hn` byte for byte.

In a separate turn, the same rule remained scoped to the original search
argument. The model requested an otherwise identical command with a
different search argument. The headless CLI reported automatic denial,
and no RTK accounting database was created. This qualifies the explicit
rule boundary and leaves automatic rewrite authorization open.

The native contract suite now inspects the generated Antigravity plugin
in a disposable home. RTK 1.2.1 and candidate 1.3.0 both install only a
`PreToolUse` rewrite for `run_command`. Both installer notices state
that Antigravity checks permission after rewriting. This hook has no
post-execution output boundary. Activation requires evidence that the
original command retains its authorization semantics or a qualified
post-execution integration.

### Idle Paperclip OpenCode receipt classification

The retained Paperclip heartbeat `60ac70f1-3e9f-4b6c-9a21-a93eb86b99e2`
had ten completed Bash callbacks at shell exit zero. Six marked exact
preserved 7,211 bytes. Four marked unqualified preserved 1,563 bytes.
The four consisted of three compound commands beginning with Git and one
standalone listing. These are the recorded classifications and no eligible
filtered result was observed. The read-only replay exported no raw command
text, paths, or output. The retained NDJSON SHA-256 is
`02c8642d7785159dcf516ba7f4b2e2d9221302169ad2952c0ee4a10ba08a16b3`.

An eligible standalone search is still required on this registration.
This audit issued no new heartbeat and preserved registered permissions.

The registration still reports idle, with LiteLLM DeepSeek V4 Pro and
permission bypass disabled. Its configured launcher at SHA-256
`2e421ccb88ae4d02ca30485b36378aa09b0005ecc748cfe1c69aecf9ccabf86d`
rejects a disposable working directory before launching OpenCode, as the
exit-78 control confirmed. From the designated checkout, a version-only
call returned OpenCode 1.18.35. Neither LiteLLM credential name resolved
in the direct SSH context. A direct canary would therefore fail to
reproduce the registration's workspace and credential contract. The
remaining verification belongs in a Paperclip-admitted read-only run
with the designated workspace and LiteLLM model route.

The coverage doctor now accepts `--paperclip-opencode-log` for one
private retained Paperclip log. It reads the native stdout events
through the existing OpenCode metrics collector and reports receipt
classifications and byte counts without exposing commands, output,
or session identities. On Ubuntu it reproduced all ten Bash events,
six exact and four unqualified, from the idle registration's log.
It exited 1 because that log had no filtered result. Two newer
candidate logs also exited 1 and contained no observed Bash events.

### Seven-day Paperclip OpenCode readback

The Ubuntu Paperclip database listed 76 finalized, uncompressed local
log records for OpenCode-local registrations over the preceding seven
days. The published coverage probe at `e03d7b9b` read the 71 records
whose stored byte counts and SHA-256 digests matched their files. Those
records span 29 registrations and contain 254 Bash callbacks with no
missing RTK receipts. The hook classified 191 as exact, 50 as
unqualified, and 13 as raw. There were zero filtered or unchanged
eligible results. The other five records had no final digest and were
excluded. This cohort includes historical registrations and measures
retained receipt coverage. It does not establish eligible filtering
on 29 workers or active coverage for the target 30-worker fleet.

### Current Paperclip OpenCode admission boundary

The current Ubuntu database lists 42 OpenCode-local registrations.
Forty are paused and two are idle. The paused set comprises 26 LiteLLM
DeepSeek Pro, six LiteLLM DeepSeek Flash, one direct DeepSeek Chat,
four SSH fixtures, and three Codex routes. Neither idle registration
had a queued or running heartbeat at readback.

The idle direct DeepSeek registration uses a dedicated canary launcher
at SHA-256 `226041800097db344b840962ca8ae10c1398649c7788f0687f67fe627117baae`.
A read-only `debug config` through that launcher in the registered
workspace exited zero. The effective configuration declared the RTK
plugin and denied tool use. The five latest successful heartbeats
for this registration had no finalized log digest. This profile
supplies a deliberate denial boundary and cannot serve as the eligible
Bash canary under its current policy. The idle LiteLLM registration
was the candidate for a Paperclip-admitted eligible result.

### Verified eligible result on portfolio slot 01

The real Paperclip OpenCode worker on the approved LiteLLM DeepSeek V4 Pro
route completed heartbeat `352f8ed8-5daf-49f0-8ec7-93efcd0290b9`. The
terminal digest matched the retained log. Both Bash events had receipts.
One of one eligible commands was filtered, presenting 2,092 of 43,892
bytes. The other event was an exact-output exception. Recovery matched
the independent ripgrep bytes. This covers one registered worker;
slot 02 and the remainder of the target fleet need their own live
evidence. [Registered canary evidence](../project-rtk-policy-into-paperclip-heads/proposal.md#eligible-opencode-result-in-a-registered-worker).

The same digest-verified Paperclip cohort contained 50 unqualified
callbacks. Forty-one had shell metacharacters and accounted for
167,663 raw bytes. Standalone whole-file reads with `cat` accounted
for 20,272 bytes across three callbacks. The remaining standalone
unqualified volume was 8,077 bytes. All 13 raw callbacks had shell
metacharacters and accounted for 3,227 bytes. The metacharacter
indicator does not identify nested executable calls or prove their
eligibility. The next workload canary should issue one standalone
search so the native receipt can attribute filtering to that call.

The idle LiteLLM registration's assignment readback still showed
one in-progress issue and one blocked issue. MEG-1415 is blocked.
The existing launcher remains tied to that assignment's checkout.
This rules out reusing the registration as a task-free canary under
the existing forced-fresh procedure. The audit issued no wakeup.

The Ubuntu general gateway was read back at PID 2964239 with the
selected runtime `0e0de60d4f900c1e753342f9ac6bec31287d8a81`.
Its [native provider canary](../activate-ubuntu-gemini-hydrogen/evidence.md#live-activation-and-provider-readback)
contained no tool calls. The independent sandboxed ACP evidence used
the sandbox's one-time permissions and verified explicit RTK recovery,
including the recovered diagnostic returned by the model. These are
distinct execution paths and leave automatic interception and the
separate Paperclip Gemini-local registration open.

The `564a3e02` contract archive passed all 37 checks on Ubuntu, OMEN,
and Legion with both their active OSS 1.2.1 and staged OSS 1.3.0
executables. In each of the six runs, the disposable Antigravity
installer check confirmed only the pre-execution rewrite hook. Host
pins remained on 1.2.1. GitHub's latest stable RTK release was v1.3.0
at readback. The 1.3.1 builds listed there were prereleases.

### Current sandbox inventory and Ubuntu Claude evidence

The Ubuntu Paperclip readback found eight sandbox environments, three
active and five archived. Two archived Daytona environments and one
active and one archived Cloudflare environment have paused assignments.
Active E2B has a provider template field. Active Daytona and Cloudflare
have no image, snapshot, or template field set. The custom image and
image setup registries are empty, and no sandbox lease is unreleased.
This inventory supplies no active assigned burst profile to verify.

The combined Ubuntu Claude DeepSeek canary completed the guarded graph
query, Context Mode statistics, one explicit RTK search and its recall.
Recall matched all 10,790 bytes of independent ripgrep stdout. The
registered Claude subscription selectors 1–3 independently returned
OAuth expiry with automatic refresh disabled. The combined explicit
RTK run verifies the existing DeepSeek route. See [native Claude evidence](../verify-unified-context-rollout/evidence.md#ubuntu-claude-subscription-recheck-and-combined-deepseek-turn).

### Independent scheduled Claude DeepSeek staging readback

The Ubuntu scheduled Claude graph candidate at `ef789bba` retained
32 files matching published Git SHA-256 values and one additional
`SHA256SUMS` manifest. The staged profile's RTK executable matched
the active verified 1.2.1 executable byte for byte. Independent
worker and fleet tests both passed the Claude-specific admission
path. They covered scoped credential staging and the scheduler's
admission and reconciliation path with fixture providers.

This extends staging evidence for an isolated scheduled Claude
profile. The staged worker still requires its approved dedicated
credential binding and a native eligible result. See [scheduled Claude staging](../admit-scheduled-claude-deepseek/evidence.md#ubuntu-staged-profile).

### Hosted RTK readback on three registered runners

The Ubuntu user services for runners 01, 02 and 03 were active.
Independent GitHub artifact downloads matched each runner name and
the pinned shared workflow revision in the [runner inventory](../verify-unified-context-rollout/evidence.md#github-actions-job-evidence-on-all-three-proxmox-runners).
All three worker exits were zero.

ProjectSites runs `46847594041` and `46843152940` on runners 01 and 03
each recorded one explicit eligible Codex command and one raw eligible
command. Their compute records identify RTK 1.2.1. These were explicit
calls. ProjectSites run `46858018036` on runner 02 exercised Claude's
automatic presentation. It recorded 25 completed Bash payloads, with
one eligible and filtered. Its receipt recorded 90,587 raw bytes and
68,348 presented bytes across all callbacks. These are successful
manual jobs on distinct runners. A current-pin recurring schedule
remains a separate acceptance check.

### Scheduled failure artifact readback

The latest schedule artifacts distinguish worker exit from workflow
completion. GitLink `46866614219`, DeskLink `46869138535`, and Megabyte
`46869164473` each recorded one Codex deadline, four rate-limited
attempts, and a DeepSeek HTTP fallback at exit zero. All three reported
zero explicit and zero raw eligible Codex commands. GitLink failed the
completion-evidence gate. DeskLink and Megabyte failed the retained
dirty-worktree gate. Ubuntu readback confirmed four modified tracked
files in DeskLink's retained checkout at `6dce41fa` and one in
Megabyte's retained checkout at `abc65a0c`.

ProjectSites `46838513425` took a different path. Native Codex
completed at exit zero with no rate-limited attempt, but its checks
failed and publication stopped. Its artifact recorded zero eligible
commands. These artifacts explain the workflow failures independently
of the zero runtime exits. The readback did not alter the schedules,
provider routes, or retained worktrees.

### OpenCode registry readback after the slot 01 canary

| Registered route | Idle | Paused | Current eligible Bash evidence |
| --- | ---: | ---: | --- |
| LiteLLM DeepSeek V4 Pro | 3 | 27 | Slot 01 verified. The two other idle agents have open assignments. The 27 paused registrations have no fresh execution evidence. |
| LiteLLM DeepSeek Flash | 0 | 6 | Paused. Cloud readback includes a terminal usage-only run with zero Bash calls. |
| Direct DeepSeek Chat | 1 | 1 | The idle qualification agent has six open assignments and a native tool denial boundary. Cloud readback includes a terminal usage-only run with zero Bash calls. |
| SSH fixtures | 0 | 4 | Paused fixture registrations. |
| OpenCode Codex route | 0 | 3 | Paused registrations. |

The new V4 Pro attempt `63a077e0-238f-4213-8f01-9b297036b92f`
failed during Paperclip setup with `Originating execution identity is unavailable`.
It produced no retained log. This is an admission failure before native
OpenCode or RTK could produce evidence. The audit did not rebind any
execution identity, alter pauses or change assignments.

A filesystem readback resolved the 30 V4 Pro registrations by their
configured absolute paths. All 30 instruction files were present. Twenty-one
carried the canonical 1.5.0 policy marker and nine lacked it. This was a
marker check, not a byte-for-byte or runtime prompt check. An executable at
the configured absolute path was found for 25 profiles. For the other five,
all paused, three also lacked their registered working directory. Twelve
paused registrations omitted the explicit permission-skip setting. These
are separate launch-path and instruction blockers. The audit did not
resolve permission defaults, execute paused workers or change any entries.

The environment join clarified the five profiles that did not resolve
to an executable on the Ubuntu control host. Two use archived SSH
environments and two use archived sandbox environments. The fifth is a
paused disposable Cloudflare copy-back fixture on an active sandbox.
Three sandbox entries do not declare an absolute local launcher. A
missing Ubuntu path is not evidence of an executable missing inside
a sandbox or on a remote runner. These five profiles therefore remain
unverified in their own environments. No local launcher repair was
appropriate for this cohort.

The active Cloudflare sandbox record has a single paused copy-back
fixture. Its only heartbeat, `14cd638a-1a8b-42c3-848d-deca816053d0`,
succeeded through the legacy driver with exit zero, but has no native
session or retained Bash log. The environment has no registered custom
image template or lease. That historical success cannot establish RTK
installation or interception in a sandbox. The fixture remains paused.
