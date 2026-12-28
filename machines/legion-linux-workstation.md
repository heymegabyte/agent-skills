# legion-linux-workstation (`legion.megabyte.space`)

- **Role**: Persistent Ubuntu 25.04 GNOME + KasmVNC AI workstation (`10.0.0.143`, Lenovo Legion 9i RTX 4090)
- **User**: `ubuntu`
- **Remote Desktop**: KasmVNC loopback `:20` (`127.0.0.1:8444` / `5920`) behind Cloudflare Access tunnel (`legion.megabyte.space`)
- **Recorded harnesses**: `agy` (`v1.5.0`), `claude`, `codex`, `opencode` (LiteLLM `llm.megabyte.space` + DeepSeek)

## Before use

- Ubuntu 25.04 [reached end of life](https://lists.ubuntu.com/archives/foundations-bugs/2026-February/545408.html). Check `/etc/os-release` and plan a backed-up migration if still installed.
- Match the machine ID and user to the intended host. Check the local KasmVNC listeners and Cloudflare Access policy before connecting.
- Keep desktop ports private. If the tunnel or authentication check fails, use the approved recovery channel without opening a public listener.
- Check the installed CLI version. From the shared checkout, run `bin/with-subscription-cli.sh agy login --status` on that host. Check other clients independently.
- Follow the [fleet policy](../control-plane/FLEET.md) for dispatch and the [provider policy](../rules/agent-provider-policy.md) for model routing.
