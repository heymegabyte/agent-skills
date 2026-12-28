# Opt-in project monitors

Claude Code clients supporting [plugin monitors](https://code.claude.com/docs/en/plugins-reference#monitors) discover the array in this directory. The legacy `.claude-plugin/monitors.json` lists only the test watcher. A successful manifest check alone cannot verify that a client starts monitors.

In a trusted project, set `EMDASH_MONITOR_ROOT` to the absolute project directory and `EMDASH_MONITOR` to one name below for that session. Start the client there. Only the matching monitor can start a tool when its skill runs. Use Node 24. Review local binaries and project configuration first.

| Name | Skill | Additional setup |
| --- | --- | --- |
| `wrangler-tail` | deploy-and-runtime-verification | Set `EMDASH_WORKER` to an authorized Worker name. Verify the active account first. |
| `gh-run-watch` | deploy-and-runtime-verification | Set `EMDASH_REPO` to owner/repository on github.com and `EMDASH_RUN_ID` to a numeric ID. Requires an authenticated GitHub CLI. |
| `vite-dev` | build-and-slice-loop | Starts local Vite on loopback with a strict port. Check for an existing server first. |
| `wrangler-logs` | observability-and-growth | Set `EMDASH_LOG` to an existing absolute regular file. Only new lines are observed. |
| `test-watch` | quality-and-verification | Starts the project’s installed Vitest watcher. Tests and project hooks can execute code. |

Vite, Vitest and Wrangler use project binaries from `node_modules/.bin`. No package is downloaded by the launcher. A GitHub watch observes an existing run for up to 20 minutes and verifies the conclusion with a separate query. It never dispatches a workflow.

Local watchers emit at most 100 generic error notifications. Raw lines stay out of the monitor stream. Inspect the underlying tool for details. A match may be incidental, and [Worker tails can be sampled](https://developers.cloudflare.com/workers/observability/logs/real-time-logs/). Silence cannot prove health.

Exit 2 means monitoring was unavailable. Exit 1 indicates a confirmed non-success conclusion or notification limit. Exit 0 can mean idle, a successful run or normal process exit. Stop the monitor through the client when finished and unset the session variables.
