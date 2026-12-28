## Active host rollout

OMEN runs the enabled user service `emdash-opencode-graph.service` with its dedicated `emdash-opencode-relay.service` dependency. The token-authenticated gateway listens only on loopback port 36806 and has cron disabled. The host root is `~/.local/share/emdash-opencode-graph`. OpenClaw is pinned to 2026.9.8 and the graph runtime to `cde7a09e3f1b5bfc5fd048b02ec853e98e43fe6a`. Eight active scheduler, gateway, worker and relay files matched their Git SHA-256 values. The locally staged OpenClaw installation reported native fs-safe support unavailable, and the gateway health and scheduled checks below succeeded.

The user service resolves the existing LiteLLM broker entry at startup and writes a mode 0600 credential to its systemd runtime directory. The relay permits only the LiteLLM destination. The dedicated worker profile currently permits guarded graph, Context Mode statistics, the canary search and its completion-report helper. Further task profiles and repository schedule adoption remain part of fleet rollout.

## Scheduled and rollback evidence

The real scheduler completed read-only run `4f3e6640-7ba7-41d5-b3f0-732bc1840499` through the persistent gateway. It exited 0 in 156.157 seconds, matched the host graph receipt, recovered the full indexed symbol `frostCedarPersistentMarker`, completed `ctx_stats` and recorded a structured completion report. The model repeated the permitted search five times and made three denied requests. All five retained search artifacts matched the independent 18,742-byte ripgrep stdout with SHA-256 `ddaa6a1fe111061ca25eacd0d6e10a150e3c8c8f4edcdd1afb12d7aaa267bd78`. There were zero missing RTK receipts. The disposable remote stayed at seed commit `b400b4a7bc0a54813f8c880d99f71d739d2c1e9b`. The host retains the sanitized run report and worker receipts.

On OMEN, `systemctl --user stop emdash-opencode-graph.service` removed the listener, relay socket and runtime credential. The existing OpenClaw controller-link and node unit states and PIDs stayed identical. Starting the dedicated gateway created a fresh process and mode 0600 credential, and authenticated health passed. The observed restored gateway PID was 182250 and relay PID was 182213. For rollback that also persists after reboot, use `systemctl --user disable --now emdash-opencode-graph.service`. Restore with `systemctl --user enable --now emdash-opencode-graph.service` and verify authenticated health before dispatch.

## Persistent gateway readback

A fresh authenticated health RPC using the installed OMEN OpenClaw configuration returned `ok: true` and default agent `main`. Systemd reported the dedicated gateway active and enabled and the relay active. Port 36806 listened on IPv4 and IPv6 loopback. The retained scheduler report still records exit 0 for gateway run `4f3e6640-7ba7-41d5-b3f0-732bc1840499`. Its retained host receipt matched the admitted checkout, checkpoint, repository and task, and the admission selected `opencode-deepseek`.

The scheduler canary establishes the isolated OpenClaw execution route. Its report identifies the local scheduler, and the retained admission and graph receipt establish the task binding. An acceptance run for the Paperclip registration requires a Paperclip dispatch with an explicit binding to an approved isolated worker route. This health check started no inference or heartbeat.
