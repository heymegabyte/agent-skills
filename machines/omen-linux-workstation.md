# Omen Kasm host

- Machine ID `omen-linux-workstation` at `omen.megabyte.space`. Operator `ubuntu`.
- On 28 December 2026, Kasm Workspaces ran on the physical host with Docker, ZFS and NVIDIA GPU access.
- Ubuntu 26.04.1 LTS, 20 logical processors, 31,243 MiB visible and an RTX 3080 Ti Laptop GPU.
  Confirm current vendor support before upgrades. Record platform support separately from local results.

## Before use

- Verify [Kasm](https://kasm.megabyte.space) behind Cloudflare Access and the private HTTPS origin
  at `127.0.0.1:14443`. The separate KasmVNC recovery desktop uses `127.0.0.1:6901`.
- In the verified omen.megabyte.space checkout use `scripts/kasm-native/verify-live.sh production`.
  Confirm eight healthy services, current registrations, pinned images and ZFS-backed data and profiles.
- Verify a new desktop, WebSocket reconnect, profile persistence and clean logout using an approved
  test account. Test GPU rendering and video encoding separately with a moving scene.
- Keep the old KVM service inactive. Never start two stacks against the same data.
  Check backups, active sessions and the restoration plan before maintenance.
- Retain Coolify eligibility. Keep Paperclip workers and GitHub jobs elsewhere. Yield Ollama GPU usage to Kasm.
- Index heymegabyte repositories on CPU only. Include approved SSH aliases, hostnames, cert instructions, MCP and Grafana metadata with source permissions and timestamps. Exclude credentials.
- Pause background work on absent telemetry or pressure on GPU, memory, desktop responsiveness or I/O. Follow the [fleet policy](../control-plane/FLEET.md).
