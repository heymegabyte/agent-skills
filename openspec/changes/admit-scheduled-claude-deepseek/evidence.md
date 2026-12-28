The scheduler integration fixture dispatched a Claude runtime plan with an exact claude-deepseek admission and verified the returned Git bundle before publication. The worker regression verifies credential exclusivity, file mode, fixed provider endpoint, graph and RTK environment, loopback relay mount, cleanup after success, and rejection of an overly broad credential file before launch.

Ubuntu's installed Claw Router accepted the generated account shape in a disposable home. A synthetic key and a fixture Claude executable verified the endpoint and model handed to the native launcher. The registered model name, deepseek-chat, is preserved. The fixture made zero authenticated requests.

The gateway configuration needs model claude-deepseek, an absolute deepSeekCredentialFile path to a service-owned mode-0600 file, and the qualified Claude DeepSeek provider socket. The private profile must include regular executable files at .local/bin/cr, .local/bin/claude, and .local/bin/rtk, plus the pinned Context Mode 2.2.4 bundle at .local/share/fleet-context/claude/server.mjs. Place the actual Claw Router executable and its libraries under `.local/lib/claw-router`. Use a regular `.local/bin/cr` launcher that execs `../lib/claw-router/cr`. Claw Router skips its own directory when resolving Claude on PATH, so the native Claude executable stays in `.local/bin`. Stage only the credential approved for this gateway worker.

An authenticated gateway canary must still verify provider execution, graph evidence, RTK receipts and Context Mode retrieval from the admitted checkout. The local and Ubuntu fixture checks establish the launch contract.

## Ubuntu staged profile

The dedicated profile is staged under `~/.local/share/emdash-claude-graph/profile-claude-2.1.292-rtk-1.2.1-context-2.2.4`. It contains Claude Code 2.1.292, RTK 1.2.1, and the Claw Router files archived from `36d68450fef2709dabc26292999cd518eb2b4d7a`. The Context Mode server SHA-256 matched the guarded launcher pin. All four artifacts started or passed their syntax check in a network-isolated Bubblewrap namespace with a cleared environment. A second isolated run initialized Context Mode over MCP, verified discovery of `ctx_search`, and completed `ctx_stats`. The staged template contains no provider credential.

The Ubuntu broker resolves the native `DEEPSEEK_API_KEY` entry, while the proposed fleet credential name `FLEET_CLAUDE_DEEPSEEK_API_KEY` did not resolve. This confirms availability for the existing native route and leaves the credential assignment for a persistent gateway open. No existing service was restarted during profile staging.

The matching gateway candidate was staged at `~/.local/share/emdash-claude-graph/runtime-ef789bba8981b3f6569f011ceb44aec629e2f126`. All 32 files passed host-side SHA-256 verification against the published Git blobs. The candidate remains staged independently of the active Codex graph gateway.

OpenClaw 2026.9.8 validated the dedicated mode-0600 gateway configuration. A disposable gateway process started with the staged harness and its own token, answered the authenticated health RPC on Ubuntu loopback port 36807, and released the port on shutdown. The staging directory retains the private configuration and pinned artifacts for activation. The smoke test used temporary gateway state and did not dispatch a provider job.

## Scheduler canary findings

A disposable scheduler run used the Ubuntu broker's already registered native DeepSeek route and a synthetic repository with a local bare remote. The first admitted run, `4f56f3b9-bbf8-430b-9878-3b36111dd219`, stopped when Claw Router skipped its own directory while resolving Claude. The provider relay recorded zero upstream connections, the bundle was absent, and the remote stayed at its seed. The replacement profile keeps the pinned Claw Router under `.local/lib/claw-router` and resolves Claude under `.local/bin`. A Bubblewrap invocation of the full router chain then printed Claude Code 2.1.292.

The second admission, `4b80671c-cef4-4c41-8517-bf5ad3d7033d`, reached the authenticated model. Its native session recorded successful guarded graph and Context Mode `ctx_stats` calls. The RTK hook did not load. Ubuntu's `/usr/bin/which` points into `/etc/alternatives`, which the worker deliberately does not mount. The adapter now uses the shell's built-in `command -v` against its existing PATH, and the regression covers a broken external `which`.

The fixed adapter at `e49c8dc58e838ecf1abf6cfb60926630e83bfa59` completed scheduler run `ef0f14ea-ba65-4e0e-97c5-ee388df4781a` in 96.04 seconds with exit 0. The scheduler matched the host graph receipt to the admission. The native session recorded one completed guarded graph call and one completed `ctx_stats` call. The model returned the full indexed `willowOrchardClaudeMarker` symbol and the recovered middle diagnostic. The read-only fixture remote stayed at `95e4422bcc84c6fd638b127b8c9fddf8ff072174`. The dedicated relay observed one allowed connection, 12 denials, and zero upstream failures. The native session recorded two Bash errors during the run. The report's graph, context, qualified search, recovery, and clean-checkout steps passed.

The qualified search presented 1,219 bytes from the 24,741-byte native Bash payload. The recovery journal recorded two reads of 24,741 bytes. The retained payload had SHA-256 `0b38c63dc1b6130023d71d1668cc91deaf1fef08a9ea3da3210f764026286704` and matched independent ripgrep stdout after the native Bash client's final newline removal. Independent stdout was 24,742 bytes with SHA-256 `d128fd71b23709873638aa5f12eabc86eef3117d767637f6523fd3b85b085434`. The operator fixture also verified that the isolated hook retains all 24,742 bytes when they are present in its supplied Bash payload.

The live worker had RTK observations, while the scheduler's aggregate report searched the coordinator directory. The scheduler now reads the admitted worker directory, checks Claude receipt binding against the gateway run ID, and uses the existing OpenCode run check. The scheduler fixture verifies both providers and excludes a mismatched Claude binding. A replay of the final run's actual receipts through the corrected collector included the filtered observation and rejected a mismatched ID. The sanitized host receipt was preserved at `~/.local/share/emdash-claude-graph/evidence/ef0f14ea-ba65-4e0e-97c5-ee388df4781a.json`.

The disposable credential copy, private worker home and temporary gateway token were removed after the run, and the loopback listener was released. The staged persistent configuration points to the hash-verified fixed runtime and split-router profile. Activation still depends on a gateway-assigned credential in the broker.

## Persistent Ubuntu service staging

Ubuntu has a disabled `emdash-claude-graph.service` user unit with the dedicated `emdash-claude-graph-relay.service` dependency and the verified `e49c8dc5` runtime. The gateway uses the private loopback configuration on port 36807. Its startup condition resolves only the assigned broker alias `FLEET_CLAUDE_DEEPSEEK_API_KEY`. A successful lookup is published atomically into the private systemd runtime directory. A synthetic broker test verified the resulting directory and file modes were 0700 and 0600, with exactly one output file.

The scoped broker entry was absent during the real negative start. Systemd reported the gateway inactive and disabled with a successful skipped condition. It removed both runtime directories and stopped the unneeded relay. Port 36807 remained closed, and the existing Codex graph gateway and relay stayed active. Unit verification passed. The verifier reported one unrelated warning in the installed `spice-vdagent.service` unit.

| Host asset | SHA-256 |
| --- | --- |
| `~/.config/systemd/user/emdash-claude-graph.service` | `29b373f55b5eb51e4a63e2d4e1b5033e037f76f9b841fe0b49037ff6765342e0` |
| `~/.config/systemd/user/emdash-claude-graph-relay.service` | `32ec158002f6e95ae0b3e87c266b9301a166f787375bf2ad896c280264b1021a` |
| `~/.local/share/emdash-claude-graph/stage-deepseek-credential` | `0cee004ef8436c0d42ceaeda4076269cafbcb8ac083c3efce264df2828a29c95` |

After the scope-specific broker alias resolves, the remaining activation evidence is an authenticated health check and scheduled three-tool receipt through the persistent service. Rollback uses `systemctl --user disable --now emdash-claude-graph.service` and verifies the loopback listener, relay and credential directory are gone.

A fresh Ubuntu preflight invoked the installed startup condition against the assigned broker alias in a disposable directory, which was removed on exit. The condition again reported the scoped alias unavailable. The persistent Claude unit was disabled and inactive, its relay was inactive, and port 36807 had no listener. The separately registered Codex graph gateway and provider relay were both active. This confirms the current Claude activation dependency through the actual credential gate, with no service start or credential substitution.
