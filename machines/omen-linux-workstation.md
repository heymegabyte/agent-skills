# omen-linux-workstation (`omen.megabyte.space`)

- **Role**: Persistent Ubuntu GNOME + KasmVNC AI workstation (`10.0.0.161`, HP Omen 17t)
- **User**: `ubuntu`
- **Remote Desktop**: KasmVNC loopback `:20` (`127.0.0.1:6901` / `5920`) behind Cloudflare Access tunnel (`omen.megabyte.space`)
- **Recorded harnesses**: `agy` (`v1.5.0`), `claude`, `codex`, `opencode` (LiteLLM `llm.megabyte.space` + DeepSeek)

## Before use

- Match the machine ID and user to the intended host. Check the local KasmVNC listeners and Cloudflare Access policy before connecting.
- Keep desktop ports private. If the tunnel or authentication check fails, use the approved recovery channel without opening a public listener.
- Check the installed CLI version. From the shared checkout, run `bin/with-subscription-cli.sh agy login --status` on that host. Check other clients independently.
- Follow the [fleet policy](../control-plane/FLEET.md) for dispatch and the [provider policy](../rules/agent-provider-policy.md) for model routing.
