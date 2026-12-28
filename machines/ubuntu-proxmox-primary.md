# Retired Ubuntu VM

The machine identifier `ubuntu-proxmox-primary` belongs to former Proxmox VM 101.
The Proxmox QEMU inventory at 11:38 UTC on 28 December 2026 showed
Coolify VM 100 running with 65,536 MiB. VMs 101 and 102 were absent.
Verify these records against current inventory before allocating host resources.
Do not boot the retired controllers, restore their runner units or target their SSH aliases.

- [Legion](legion-linux-workstation.md) owns Paperclip and its PostgreSQL database.
- [Omen](omen-linux-workstation.md) owns native Kasm Workspaces.
- Use [current fleet policy](../control-plane/FLEET.md) for dispatch and recovery.
  Freeze writes and verify backups before any authorized restoration.

## Historical reference

The dated inventory and commands below document the previous installation.
They provide no current authorization, service, credential or connectivity guarantee.

- Machine ID `ubuntu-proxmox-primary`. Persistent Ubuntu Desktop VM in Proxmox with eight logical CPUs and approximately 15 GiB RAM. Prefer Codex for setup.

### Historical · Before dispatch

- Verify the target identity, current CLI sessions, available capacity and operator pause state. Preserve existing official profiles.
- Follow the [fleet policy](../control-plane/FLEET.md) and [roster](../control-plane/fleet.json). Keep Actions disabled by default. Use manual dispatch only for authorized one-off commands.
- Use OpenCode through LiteLLM for routine DeepSeek work. Check the [runtime policy](../control-plane/RUNTIME.md) before using the separate direct fallback.

### Historical · Recorded operation (October 2026)

Treat the following inventory as historical. Recheck service health and authentication before relying on it.

- Shared skills: heymegabyte/agent-skills at ~/ai/repos/agent-skills. Fifteen-minute clean fast-forward sync; repository-local skills override shared guidance.
- Three independently persistent organization runners provide concurrent job slots, labels self-hosted/linux/ubuntu/persistent/proxmox-vm/agent/codex/claude/opencode. User linger enabled.
- Fleet descendants share six CPUs, MemoryHigh=8G and MemoryMax=10G; desktop/interactive agents remain outside that budget.
- OpenClaw 2026.9.8 primary Gateway: authenticated loopback http://127.0.0.1:18789. Desktop VNC remains private.
- Claw Router is dennisonbertram/claw-router. Existing Codex profile authenticated; all three isolated Claude subscription profiles authenticated/enabled on 2026-10-08. Check live readiness before routing.
- OpenCode 1.18.35 recorded with direct DeepSeek. Infisical get-secret uses a project-scoped viewer Machine Identity at https://app.infisical.com, Megabyte Labs / Agent Fleet / prod /, through official CLI single-secret retrieval; known-secret availability verified. Owner provided a protected local DeepSeek credential on 2026-10-10; get-secret selected its explicit local source, direct DeepSeek Flash API verified. Never route local CLI/DeepSeek compute through Cloudflare AI Gateway or paid OpenAI/Anthropic API fallbacks.
- UFW active with incoming deny/outgoing allow; Fail2ban active; SSH uses a user OpenSSH service on loopback for owner-only Cloudflare Access and 10.0.0.156 for owner WARP private access, with public-key authentication and no public port 22. No SSH Fail2ban jail is configured. qemu-guest-agent is installed and active (verified 2026-10-10).
- Cua Driver 0.34.0: local graphical-session service, skills/MCP in native clients. Accessibility calculator test passed; WinRects activation/screenshot test still requires verification after desktop logout/login. One desktop input controller at a time. No Browser Harness.

### Historical · Persistent state and recovery

`~/ai/repos/<repo>`, `~/ai/worktrees/<repo>/<run-id>`, `~/ai/runners/worker-01..03`, `~/ai/logs/<run-id>`, `~/ai/state`; ~/.openclaw, ~/.codex and ~/.claw-router retain official persistent state. Cross-agent visibility intentionally open on this trusted-owner host.

Private machine repository: ProfessorManhattan/ubuntu.megabyte.space at ~/ai/repos/ubuntu.megabyte.space. Hourly allowlisted non-secret snapshots commit/push changed recovery configuration. Credentials, screenshots, transcripts and personal/project files excluded; full-VM backups belong in Proxmox. Loopback VNC 127.0.0.1:5900 shares an active unlocked GNOME session; Proxmox console handles recovery. Public desktop exposure is cancelled/deferred; owner will configure deskl.ink separately. No Cloudflare desktop resources created.

Approved projects and surfaces: control-plane/fleet.json. Runtime coding contract: control-plane/RUNTIME.md. Host operations: control-plane/FLEET.md. Complete reinstall/recovery instructions: private machine README. Live observations supersede this inventory.

### Historical · Runner/media toolkit (2026-10-10)

uv/uvx 0.13.0, Ruff 0.17.0, yt-dlp 2026.08.19 and HTTPie 3.2.4 installed in user-owned persistent paths; jq already installed. Native package/Homebrew/Docker setup is versioned at the private machine repository's `scripts/install-toolkit.sh`, `toolkit/apt-packages.txt` and `toolkit/Brewfile`. Owner completed privileged setup; all 25 toolkit checks and all media/container smoke checks passed on 2026-10-10. Homebrew 7.0.9 and Docker Engine 29.9.0 are operational. Inspect `~/ai/state/toolkit-verification.json` for actual current availability. PATH drop-ins preserve existing native agent/Volta tools and do not stop active jobs. GNOME automatic idle suspend is disabled for AC and battery. Full setup/recovery, container privileges, UFW port semantics, disk ownership and checks live in the private machine README. Container work should use resource limits and per-run names; Docker containers do not inherit the user fleet slice automatically. No secrets or Docker volumes/caches are git-backed.

Read-only `ubuntu-host-health.timer` checks host services, disk/inodes, memory, loopback readiness and maintenance freshness every five minutes. Derived state: `~/ai/state/host-health.json`; setup: private machine `scripts/install-host-health.py`. No project scheduling, secret reads, automatic remediation/pruning/reboot or external alert delivery. October observation: three runners online, approximately 95 GiB disk/12 GiB memory free, only pending reboot warning. Use a planned maintenance window and drain active jobs and pause dispatch before reboot. Proxmox autostart/off-VM backups/restore testing remain hypervisor responsibilities, not verified from the guest. DeepSeek uses the owner-selected protected local source, independent of the Infisical folder; direct API verified on 2026-10-10.

Infisical US enrollment verified 2026-10-10: owner CLI profile desktop-us, separate persistent project-scoped runner identity ubuntu-proxmox-primary-runners, one-hour access tokens; machine read succeeded and write was denied. Five explicitly selected host Cloudflare credentials copied from the previous EU source without bulk export/logging. Active broker points to US; previous EU config/identity retained privately for recovery. DeepSeek remains an explicit protected local source. Enrollment/recovery: private machine scripts/enroll-infisical-us.py and README; credentials never git-backed. No runner restart is required because the broker reads current configuration on each call.

### Historical · Paperclip and remote SSH (2026-10-10)

Paperclip upstream paperclipai/paperclip stable 2026.1005.0 is installed through its managed CLI at ~/.paperclip/cli. paperclipai.service runs authenticated/public on 127.0.0.1:3100. https://swarml.ink is protected by owner-only Cloudflare Access (email PIN, 12h); native Paperclip account setup is separate and first-owner enrollment remains interactive. PostgreSQL 17 runs in a digest-pinned Docker container, persistent volume agent-paperclip_paperclip-postgres, loopback 54329; hourly private database + instance backups retain seven days at ~/ai/backups/paperclip. Database restore into scratch passed with 226 tables. No project recurring schedules were added in Paperclip.

ubuntu.megabyte.space routes through the same dedicated ubuntu-proxmox-primary-private-apps tunnel to 127.0.0.1:2222. agent-fleet-sshd.service runs user-local Ubuntu OpenSSH packages at ~/ai/tools/openssh; only owner public-key login, no root/password/PAM/agent forwarding. Four ProfessorManhattan GitHub public keys enrolled, preserved existing authorized keys. SSH exec, persistent native CLI PATH and SFTP verified. agent-fleet-private-tunnel.service, database/app/backup services use systemd boot persistence and existing linger. No incoming firewall change; desktop VNC remains private. Cloudflare swarml.ink TLS >=1.2, TLS 1.3, HTTPS, WebSockets and private cache bypass configured.

Mac setup: private machine README + scripts/setup-macos-ssh.sh imports ubuntu.megabyte.space alias with absolute local cloudflared ProxyCommand and pinned VM public host key. Emdash must import the SSH config alias. Full Mac/Emdash login awaits owner-side verification. Machine README is canonical setup/recovery; protected credentials, private host key, Paperclip data and sensitive local archives are excluded from git. Cloudflare scoped token can silently return partial empty listings; confirm the intended account and token scope before interpreting an empty result. Escalate missing access through the owner.

### Cloudflare One private SSH

Owner macOS WARP profile `Ubuntu owner Mac private SSH` routes only 10.0.0.156/32 in Traffic only mode, preserving OS DNS and public Internet routing. Existing persistent private-apps cloudflared tunnel carries the route; Gateway allows owner SSH TCP2222 and denies other destination access. SSH requires existing enrolled public keys; its user daemon binds loopback plus the private IP. UFW remains enabled. Mac enrollment and Emdash alias `ubuntu.megabyte.space` are documented in ProfessorManhattan/ubuntu.megabyte.space README and scripts/setup-macos-warp.sh. The single ubuntu.megabyte.space alias uses a Mac ProxyCommand helper: connected/reachable WARP first, Cloudflare Access otherwise. No Ubuntu WARP client is installed. Keep the DHCP address reserved; Mac enrollment/end-to-end verification requires the Mac.

### Historical · Recovery checks

- Compare the latest successful backup with the recovery objective. Verify a scratch restore before relying on it. Track VM, database and application state separately.
- Verify the pinned SSH host key on both connection paths. Stop on a mismatch and confirm any rotation through an independent trusted channel.
- Check Docker port publication separately from UFW. Verify container limits and loopback bindings before restoring services.
