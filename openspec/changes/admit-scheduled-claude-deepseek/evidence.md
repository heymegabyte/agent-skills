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
