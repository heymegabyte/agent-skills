# Legion Paperclip host

- Machine ID `legion-linux-workstation` at `legion.megabyte.space`. Operator `ubuntu`.
- On 28 December 2026, Legion hosted the Paperclip controller, PostgreSQL and local workers.
- Ubuntu 26.04.1 LTS, 32 logical processors, 62,718 MiB visible, ZFS storage.
  Recheck capacity, service health and operator approval before every handoff.

## Target configuration

- Serve live Ubuntu GNOME through private KasmVNC at legion.megabyte.space. Verify Orca and native Codex, Claude and agy sign-in. Delegate all browser automation off Legion.
- Retain Paperclip host inventory and local vLLM at vllm.megabyte.space with 8192 context, 0.56 GPU memory utilization and two concurrent sequences. Verify GPU readiness first.
- Follow [homelab routing](../rules/homelab-routing.md) for recovery, SSO and task containers.

## Before dispatch

- Verify [swarml.ink](https://swarml.ink) behind Cloudflare Access and native Paperclip login.
  Check the company and the active controller before using any CLI, MCP or board session.
- Check `paperclipai.service`, `legion-cloudflared.service`, the loopback health route on
  `127.0.0.1:3100` and the private `paperclip-legion-db` service. Verify ZFS and backup freshness.
- Confirm eligible work, lease ownership, limits and [model routing](../rules/agent-provider-policy.md).
  Keep subscription clients separate and use OpenCode through LiteLLM for qualified DeepSeek work.
- Follow the [fleet guide](../control-plane/FLEET.md). Keep Coolify target access for approved
  workloads. Do not add unrelated services or count GitHub listeners as workers.
- Keep recovery desktop access private on `127.0.0.1:8444`. Verify the tunnel before use.
  Check each installed client independently. Never reuse operator credentials in a worker.

## Recovery

Use the swarml.ink operator runbook. Drain with native maintenance, check active and pending
work and verify the recovery point before changing a service. Confirm one writer, a healthy
private origin, two subsequent ticks and a real worker start separately.
Reconcile interrupted leases, costs and checkouts before admitting more work.

Three GitHub listener processes remained at the December check. Verify the live registration
and drain state with the owner before retirement. A process count cannot confirm deregistration.
