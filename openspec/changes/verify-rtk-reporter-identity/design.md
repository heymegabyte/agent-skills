## Qualification boundary

The local source checkout ran the isolated CLI contract with RTK 1.2.1 and the versions listed in the manual control-plane workflow. The 42 checks included TypeScript, pnpm, Jest, ESLint, ripgrep and the Playwright test runner. A second invocation with only Jest and pnpm passed 38 checks including all six Jest scenarios. Both used disposable workspaces. No browser, model, live runner, subscription or remote gateway was needed.

Run `python3 -B control-plane/rtk-contract.py --rtk "$RTK" --pnpm "$PNPM" --jest "$JEST"` with absolute executable paths. For the full profile also supply `--rg`, `--tsc`, `--eslint` and `--playwright` with their respective paths. Use an installed Playwright package with its local bin directory. An install that skipped package scripts may require the actual pnpm native executable.

Check the structured reporter data against the names and outcomes of every generated test. The expected failed assertion must include both fixture values. Check counts, exit status and retained output separately. Only compare byte equality on the same captured JSON stream since separate runs may differ in timing.

### control-plane/rtk-contract.py

- Lines 1–69. Parse the complete structured report before comparing its value. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 70–242. Isolate the Git environment and compare status and command behavior against local fixtures. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 243–329. Check accounting and independent recovery after concurrent calls. [github.com](https://github.com/rtk-ai/rtk).
- Lines 330–367. Separate adapter recovery ownership between temporary workspaces. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 368–420. Use a distinct Vitest diagnostic when testing retention limits. [vitest.dev](https://vitest.dev/guide/reporters).
- Lines 421–537. Exercise pruning and recovery commands in isolated processes. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 538–583. Check stdout and stderr independently. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 584–670. Compare presentation with the Claude hook response. [code.claude.com](https://code.claude.com/docs/en/hooks#posttooluse-decision-control).
- Lines 671–770. Preserve byte-sensitive output and explicit filter behavior. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 771–829. Ensure an unresolved conflict remains visible. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 830–899. Distinguish interruption from missing executables. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 900–976. Check compiler diagnostics across direct and package invocations. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/compiler-options.html).
- Lines 977–1034. Validate warning identity before accepting the lint result. [eslint.org](https://eslint.org/docs/latest/use/command-line-interface).
- Lines 1035–1047. Require integer counts and singleton objects. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 1048–1076. Match the suite and the complete set of test outcomes with no substitutions. [raw.githubusercontent.com](https://raw.githubusercontent.com/microsoft/playwright/main/packages/playwright/types/testReporter.d.ts).
- Lines 1077–1099. Check the resolved path, test name and actual assertion failure. [github.com](https://github.com/jestjs/jest/blob/main/packages/jest-test-result/src/types.ts).
- Lines 1100–1178. Keep reporter JSON and human output checks distinct. [playwright.dev](https://playwright.dev/docs/test-reporters).
- Lines 1179–1245. Exercise native Jest and direct bypass output independently. [jestjs.io](https://jestjs.io/docs/cli).
- Lines 1246–1284. Resolve the local Jest binary using both pnpm forms. [pnpm.io](https://pnpm.io/cli/exec).
- Lines 1285–1381. Check the installed release before interpreting recall behavior. [github.com](https://github.com/rtk-ai/rtk/releases/tag/v1.2.1).
- Lines 1382–1418. Treat initialization as local configuration evidence only. [antigravity.google](https://antigravity.google/docs/cli/reference/).
- Lines 1419–1495. Inspect generated Codex hook settings in the temporary home. [developers.openai.com](https://developers.openai.com/codex/hooks/).
- Lines 1496–1591. Compare search output against the matching files and patterns. [github.com](https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md).
- Lines 1592–1620. Keep the optional mise task fixtures separate from the default run. [mise.jdx.dev](https://mise.jdx.dev/cli/tasks.html).
- Lines 1621–1678. Compare branch inventory with Git in the disposable repository. [git-scm.com](https://git-scm.com/docs/git-branch).
- Lines 1679–1720. Check that a filename containing the clean status phrase remains visible. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 1721–1767. Require stdout diagnostics from the failed install fixture. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 1768–1798. Reject an orphan pnpm option and permit either companion tool. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 1799–1866. Pass the resolved executable into the requested isolated probes. [docs.python.org](https://docs.python.org/3/library/subprocess.html).

### control-plane/tests/test_rtk_readiness.py

- Lines 1–43. Isolate subprocess results from external programs. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 44–88. Reject incorrect totals, missing tests and unrelated failures. [playwright.dev](https://playwright.dev/docs/test-reporters).
- Lines 89–146. Exercise both native and bypass reports with incorrect fields. [jestjs.io](https://jestjs.io/docs/cli).
- Lines 147–160. Distinguish syntax errors from missing executables. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 161–178. Reject substitutions within an otherwise valid failed suite. [github.com](https://github.com/jestjs/jest/blob/main/packages/jest-test-result/src/types.ts).

## Historical record review

The following sources describe the relevant interfaces. Historical identifiers, fleet counts and private receipts remain observations from the original record. A local check cannot revalidate remote authentication or establish present deployment, latency, quota or billed savings. Recheck those claims on the specific authorized host before using them for current decisions.

### openspec/changes/qualify-rtk-native-shell-interception/evidence.md

- Lines 1–12. Preserve the original artifact, architecture and release pin. [github.com](https://github.com/rtk-ai/rtk/releases/tag/v1.2.1).
- Lines 13–14. Keep NUL-delimited Git output byte exact. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 15–20. Isolate CLI verification from host profile activation. [github.com](https://github.com/rtk-ai/rtk).
- Lines 21–24. App-server execution alone cannot prove model-issued interception. [developers.openai.com](https://developers.openai.com/codex/app-server/).
- Lines 25–28. Attribute counters only to the designated run. [github.com](https://github.com/rtk-ai/rtk/blob/develop/docs/usage/FEATURES.md).
- Lines 29–34. Account for hook trust and the exact event supported. [developers.openai.com](https://developers.openai.com/codex/hooks/).
- Lines 35–40. Distinguish presentation filtering from command rewriting. [github.com](https://github.com/rtk-ai/rtk/blob/develop/docs/usage/FEATURES.md).
- Lines 41–46. Keep the completed-output adapter tied to the V1 callback. [opencode.ai](https://opencode.ai/docs/build/plugins/migrate-v1/).
- Lines 47–52. Evaluate callback visibility on the recorded OpenCode release. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 53–56. Readiness and successful model execution require separate observations. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 57–62. Keep actual compiler status alongside shortened diagnostics. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/compiler-options.html).
- Lines 63–66. Treat per-profile settings as configuration evidence. [code.claude.com](https://code.claude.com/docs/en/hooks#posttooluse-decision-control).
- Lines 67–72. Separate the Gemini protocol fixture from the Antigravity alias. [geminicli.com](https://geminicli.com/docs/hooks/reference/).
- Lines 73–76. Compare exact machine-readable output across adapters. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 77–80. Preserve the database source and required run labels. [github.com](https://github.com/rtk-ai/rtk/blob/develop/docs/usage/FEATURES.md).
- Lines 81–84. Record counters only for observed plugin events. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 85–92. Resolve the executable before attributing shell behavior. [antigravity.google](https://antigravity.google/docs/cli/reference/).
- Lines 93–98. Verify gateway plugin loading independently of installation. [docs.openclaw.ai](https://docs.openclaw.ai/cli/plugins/install).
- Lines 99–104. Keep model route and executable inventory independent. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 105–110. Retain the host-specific completed Bash event as the observation unit. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 111–116. Match the control with its enabled run on the same host. [github.com](https://github.com/rtk-ai/rtk/blob/develop/docs/usage/FEATURES.md).
- Lines 117–120. Require the launcher mode that accepts the plugin overlay. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 121–126. Distinguish a published launcher from an observed callback. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 127–134. Denied requests supply no completed shell output. [opencode.ai](https://opencode.ai/docs/permissions/).
- Lines 135–144. Separate provider counters from filtered byte measurements. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 145–150. Qualify persistent activation per profile and host. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 151–154. Retain exit and byte parity for structured Git data. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 155–158. Preserve interactive approval boundaries. [opencode.ai](https://opencode.ai/docs/permissions/).
- Lines 159–162. One-time approval is confined to the observed call. [opencode.ai](https://opencode.ai/docs/permissions/).
- Lines 163–166. Verify the native event name against the client version. [code.claude.com](https://code.claude.com/docs/en/hooks#posttooluse-decision-control).
- Lines 167–172. Keep permission decisions independent of output presentation. [code.claude.com](https://code.claude.com/docs/en/hooks#posttooluse-decision-control).
- Lines 173–178. Record the completed-tool alternative separately from pre-tool rewriting. [code.claude.com](https://code.claude.com/docs/en/hooks#posttooluse-decision-control).
- Lines 179–186. Check the response boundary used for raw recovery. [code.claude.com](https://code.claude.com/docs/en/hooks#posttooluse-decision-control).
- Lines 187–190. Distinguish launch configuration from observed execution. [code.claude.com](https://code.claude.com/docs/en/hooks#posttooluse-decision-control).
- Lines 191–194. Limit hook conclusions to the inspected Codex build. [developers.openai.com](https://developers.openai.com/codex/hooks/).
- Lines 195–202. Keep discovery counts separate from real interception receipts. [github.com](https://github.com/rtk-ai/rtk/blob/develop/docs/usage/FEATURES.md).
- Lines 203–208. Registration alone cannot establish runner availability. [docs.github.com](https://docs.github.com/en/rest/actions/self-hosted-runners).
- Lines 209–212. Trace the gateway event at which a result becomes visible. [docs.openclaw.ai](https://docs.openclaw.ai/concepts/agent-loop).
- Lines 213–218. Preserve the failing OpenSpec counts as historical diagnostics. [github.com](https://github.com/Fission-AI/OpenSpec/blob/main/docs/cli.md#openspec-validate).
- Lines 219–226. Verify local filter trust independently of upstream descriptions. [github.com](https://github.com/rtk-ai/rtk/blob/develop/docs/usage/FEATURES.md).
- Lines 227–232. Keep native recall separate from adapter recovery. [github.com](https://github.com/rtk-ai/rtk/blob/develop/docs/usage/FEATURES.md).
- Lines 233–238. Preserve search output and exit semantics before promotion. [github.com](https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md).
- Lines 239–246. Evaluate child sessions independently of the parent. [opencode.ai](https://opencode.ai/docs/agents/).
- Lines 247–252. Check the first completed call after profile initialization. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 253–256. A configured prompt path alone does not establish instruction loading. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 257–260. Distinguish workspace injection from active gateway state. [docs.openclaw.ai](https://docs.openclaw.ai/concepts/agent-loop).
- Lines 261–266. Keep client-specific hook support separate from shared guidance. [developers.openai.com](https://developers.openai.com/codex/hooks/).
- Lines 267–272. Verify effective profile and plugin paths independently. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 273–280. Qualify the recorded host and provider combination only. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 281–286. Keep the native profile boundary explicit. [code.claude.com](https://code.claude.com/docs/en/hooks#posttooluse-decision-control).
- Lines 287–290. Preserve failed activation attempts alongside positive evidence. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 291–294. Require per-run observations before attributing tool coverage. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 295–298. Separate synthetic fleet records from gateway turns. [docs.openclaw.ai](https://docs.openclaw.ai/concepts/agent-loop).
- Lines 299–308. Inspect launchers independently of authentication state. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 309–312. Keep actual test failures and Git conflict output recoverable. [vitest.dev](https://vitest.dev/guide/reporters).
- Lines 313–316. Treat interruption as a distinct subprocess outcome. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 317–320. Bind runner evidence to its concrete host and run. [docs.github.com](https://docs.github.com/en/rest/actions/self-hosted-runners).
- Lines 321–332. Distinguish scheduled delivery from successful execution. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 333–346. Keep admin reachability separate from deployment success. [docs.openclaw.ai](https://docs.openclaw.ai/gateway/admin-http-rpc).
- Lines 347–350. Restrict paired-run conclusions to the sampled route. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 351–356. Limit registration results to the isolated gateway. [docs.openclaw.ai](https://docs.openclaw.ai/cli/plugins/install).
- Lines 357–364. Require an actual tool event before recording interception. [docs.openclaw.ai](https://docs.openclaw.ai/concepts/agent-loop).
- Lines 365–368. Model inventory is configuration evidence only. [docs.openclaw.ai](https://docs.openclaw.ai/gateway/admin-http-rpc).
- Lines 369–372. Separate tool permission from model selection. [opencode.ai](https://opencode.ai/docs/permissions/).
- Lines 373–378. Preserve the activation and rollback boundary. [docs.openclaw.ai](https://docs.openclaw.ai/cli/plugins/install).
- Lines 379–382. Treat the observed production route separately from requested routing. [docs.openclaw.ai](https://docs.openclaw.ai/concepts/agent-loop).
- Lines 383–402. Check post-tool handling against the actual client event. [code.claude.com](https://code.claude.com/docs/en/hooks#posttooluse-decision-control).
- Lines 403–428. Bind plugin receipts to a concrete bundle version. [docs.openclaw.ai](https://docs.openclaw.ai/cli/plugins/install).
- Lines 429–460. Keep runner registration and readiness evidence distinct. [docs.github.com](https://docs.github.com/en/rest/actions/self-hosted-runners).
- Lines 461–475. Compare cache counters and latency separately within each matched pair. [docs.anthropic.com](https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching).
- Lines 476–477. Distinguish historical CI triggers from the current manual workflow. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
- Lines 478–491. Keep host canaries scoped to versioned callback APIs. [opencode.ai](https://opencode.ai/docs/build/plugins/migrate-v1/).
- Lines 492–495. Model discovery cannot establish usable quota or authentication. [antigravity.google](https://antigravity.google/docs/cli/reference/).
- Lines 496–529. Match trace and usage receipts before aggregation. [langfuse.com](https://langfuse.com/faq/all/opentelemetry-logs-metrics-span-links).
- Lines 530–547. Separate observed events from launcher installation. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 548–577. Verify workflow and attempt identifiers for each runner sample. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 578–591. Interpret gateway health at the time of observation. [docs.openclaw.ai](https://docs.openclaw.ai/gateway/admin-http-rpc).
- Lines 592–601. Scope client inventory to the executable and profile. [antigravity.google](https://antigravity.google/docs/cli/reference/).
- Lines 602–630. Retain private recovery artifacts without replaying source commands. [github.com](https://github.com/rtk-ai/rtk/blob/develop/docs/usage/FEATURES.md).
- Lines 631–645. Require a unique matching receipt before attributing usage. [langfuse.com](https://langfuse.com/faq/all/opentelemetry-logs-metrics-span-links).
- Lines 646–655. Identify the Antigravity alias before interpreting client capability. [antigravity.google](https://antigravity.google/docs/cli/reference/).
- Lines 656–661. Treat launcher canaries as release-specific. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 662–665. Keep the direct wrapper and piped Nx result separate. [nx.dev](https://nx.dev/docs/reference/nx-commands).
- Lines 666–667. Preserve the distinction between telemetry and billable usage. [langfuse.com](https://langfuse.com/faq/all/opentelemetry-logs-metrics-span-links).
- Lines 668–673. Only reviewed hook outcomes establish capability. [developers.openai.com](https://developers.openai.com/codex/hooks/).
- Lines 674–697. Keep workflow results distinct from current deployment status. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 698–701. Separate provider evidence from estimates. [langfuse.com](https://langfuse.com/faq/all/opentelemetry-logs-metrics-span-links).
- Lines 702–717. Preserve gateway runtime and rollback scope. [docs.openclaw.ai](https://docs.openclaw.ai/concepts/agent-loop).
- Lines 718–723. Hosted workflow success alone does not demonstrate edge publication. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/commands/workers/).
- Lines 724–729. Check project-local executable resolution for pnpm type checks. [pnpm.io](https://pnpm.io/cli/exec).
- Lines 730–739. Require distinct child observations before claiming inheritance. [opencode.ai](https://opencode.ai/docs/agents/).
- Lines 740–747. Bound the recursive session tree and avoid revisiting sessions. [www.sqlite.org](https://www.sqlite.org/lang_with.html).
- Lines 748–751. Check diagnostic and machine-readable lint output separately. [eslint.org](https://eslint.org/docs/latest/use/command-line-interface).
- Lines 752–755. Preserve Vitest failure details and status. [vitest.dev](https://vitest.dev/guide/reporters).
- Lines 756–775. Keep cross-host opportunity counts distinct from actual interceptions. [github.com](https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md).
- Lines 776–781. Verify permission separately from registration. [opencode.ai](https://opencode.ai/docs/permissions/).
- Lines 782–794. Account for cache reads independently in counterbalanced comparisons. [docs.anthropic.com](https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching).
- Lines 795–802. Preserve failed tool output without an automatic retry. [playwright.dev](https://playwright.dev/docs/test-reporters).
- Lines 803–816. Compare the actual Git blobs for generated instruction changes. [git-scm.com](https://git-scm.com/docs/git-cat-file).
- Lines 817–826. Keep warning-sensitive Nx output raw. [nx.dev](https://nx.dev/docs/reference/nx-commands).
- Lines 827–838. Use workflow-specific run evidence for schedule observations. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 839–878. Distinguish approved execution from a registered tool. [opencode.ai](https://opencode.ai/docs/permissions/).
- Lines 879–936. Use read-only session evidence and account for incomplete events. [sqlite.org](https://sqlite.org/uri.html).
- Lines 937–978. Historical push and pull request results do not imply active triggers. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
- Lines 979–1010. Separate configured permissions from successful calls. [opencode.ai](https://opencode.ai/docs/permissions/).
- Lines 1011–1018. Inspect the effective plugin callback for each session. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 1019–1084. Server initialization is distinct from a successful tool call. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle).
- Lines 1085–1151. Retain session provenance when aggregating workflow observations. [sqlite.org](https://sqlite.org/uri.html).
- Lines 1152–1168. Recalculate the 94.6% payload change independently from cache counts and duration. [docs.anthropic.com](https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching).
- Lines 1169–1184. Preserve the dated inventory as a snapshot. [docs.github.com](https://docs.github.com/en/rest/actions/self-hosted-runners).
- Lines 1185–1194. Link runner identities to the individual canary jobs. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 1195–1196. Scope the Hydrogen catalog observation to the then-installed client. [antigravity.google](https://antigravity.google/docs/cli/reference/).
- Lines 1197–1204. Check repeated Codex initialization in a disposable profile. [developers.openai.com](https://developers.openai.com/codex/hooks/).
- Lines 1205–1206. Keep installer handling and executable availability separate. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 1207–1212. Use structured Jest results for the intended failing and passing tests. [jestjs.io](https://jestjs.io/docs/cli).
- Lines 1213–1216. Distinguish package-script resolution from a globally available Jest. [pnpm.io](https://pnpm.io/cli/run).
- Lines 1217–1230. Require paired telemetry records and keep unmatched data unattributed. [langfuse.com](https://langfuse.com/faq/all/opentelemetry-logs-metrics-span-links).
- Lines 1231–1232. Treat initializer effects as separate from runtime plugin behavior. [opencode.ai](https://opencode.ai/docs/plugins/).
- Lines 1233–1244. Require a scoped executor and authorized command for a live route claim. [opencode.ai](https://opencode.ai/docs/permissions/).
- Lines 1245–1253. Separate schedule delivery, runtime exit and completion evidence. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 1254–1259. Preserve the one-run attribution boundary for fallback usage. [langfuse.com](https://langfuse.com/faq/all/opentelemetry-logs-metrics-span-links).
- Lines 1260–1267. Distinguish executable wrappers from tool permission. [opencode.ai](https://opencode.ai/docs/permissions/).
- Lines 1268–1271. Keep full history and status output comparisons separate. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 1272–1273. Preserve the caller revision and route of the manual canary. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 1274–1281. Check both native hook layouts without asserting runtime activation. [code.claude.com](https://code.claude.com/docs/en/hooks#posttooluse-decision-control).
- Lines 1282–1291. Compare raw and recovered output from the same search fixture. [github.com](https://github.com/BurntSushi/ripgrep/blob/master/GUIDE.md).
- Lines 1292–1302. Keep cache differences explicit in matched controls. [docs.anthropic.com](https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching).
- Lines 1303–1317. Recalculate the 95.4% byte reduction independently of provider usage. [docs.anthropic.com](https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching).
- Lines 1318–1325. Separate transient workflow failures and subsequent successful canaries. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 1326–1346. Preserve the native callback newline boundary and profile isolation. [code.claude.com](https://code.claude.com/docs/en/hooks#posttooluse-decision-control).
- Lines 1347–1365. Distinguish installed catalog and rule visibility from a usable model route. [antigravity.google](https://antigravity.google/docs/cli/reference/).
- Lines 1366–1373. A run identifier and process ID can repeat across invocations. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/variables).
- Lines 1374–1377. Verify unique invocation allocation separately from workflow provenance. [docs.python.org](https://docs.python.org/3/library/uuid.html).
- Lines 1378–1385. Keep Codex version classifications tied to the audited releases. [developers.openai.com](https://developers.openai.com/codex/hooks/).
- Lines 1386–1389. Treat hosted job receipts as historical evidence. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 1390–1399. Require the Playwright fixture outcomes as well as exact JSON preservation. [playwright.dev](https://playwright.dev/docs/test-reporters).
- Lines 1400–1413. Keep hosted architectures and candidate checks separate from the local replay. [docs.github.com](https://docs.github.com/en/rest/actions/workflow-runs).
- Lines 1414–1414. Scope the stable release comparison to its named tag. [github.com](https://github.com/openai/codex/releases/tag/rust-v0.173.0).
