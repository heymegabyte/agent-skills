# macos-owner-primary (`macbook-pro.megabyte.space`)

- **Role**: Owner primary macOS Apple Silicon workstation (`10.0.0.138`)
- **User**: `Apple`
- **Recorded harnesses**: `agy` (`v1.5.0`), `claude`, `codex`, `opencode` (LiteLLM `llm.megabyte.space` + DeepSeek)
- **Skills Path**: `/Users/Apple/.agentskills`

## Before use

- Compare the active skills path with the registered machine profile. Resolve symlinks and compare Git roots before syncing to avoid updating the wrong checkout.
- Verify the owner session and active client profile. Keep credentials and raw status output on the Mac.
- Check the installed CLI version. From the shared checkout, run `bin/with-subscription-cli.sh agy login --status` on that host. Check other clients independently.
- Follow the [fleet policy](../control-plane/FLEET.md) for dispatch and the [provider policy](../rules/agent-provider-policy.md) for model routing.
