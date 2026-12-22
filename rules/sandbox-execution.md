---
last_reviewed: 2026-10-06
superseded_by: null
name: "sandbox-execution"
priority: 3
pack: "ai"
triggers:
  - "sandbox"
  - "runner"
  - "untrusted code"
  - "ubuntu desktop"
paths:
  - "concern:ai-features"
---

# Isolated Execution / Runner Selection

Isolation is build hygiene, but Cloudflare Sandbox is **not** the default coding-agent runtime.

## Runtime order

1. Local worktree for trusted edits, lint and builds. A worktree shares host privileges. Isolate untrusted code before installing dependencies or running tests.
2. `@cloudflare/computer` — lightweight Cloudflare-hosted agent filesystem/file-editing/Git/shell work where its abstraction fits. It is not a GUI desktop.
3. Daytona — preferred ephemeral full-Linux coding workspace.
4. Coolify MCP-managed runner — persistent/self-hosted Linux and Docker-heavy integration work.
5. Approved independent Ubuntu VM runner for native work. Keep GitHub Actions disabled by default and cron monitoring-only.
6. Another explicitly configured runner only when the above cannot satisfy the task.

Do not route ordinary coding-agent jobs to Cloudflare Sandbox merely because Cloudflare offers it.

## Release flow

```
edit → build/test in worktree/runner → deploy production → Browser Run production verification
```

Use the approved release owner and scoped cache purge for authorized deployments. Verify the serving revision. Keep preview environments disabled under the current project policy.

## Remote runner requirements

- isolated workspace/worktree;
- reproducible checkout;
- deny production credentials to untrusted jobs. Limit outbound destinations, runtime, storage, memory and CPU.
- build/test/Playwright support;
- logs + artifacts;
- cleanup/reset;
- deterministic commit/artifact handoff;
- no customer prod data copied in unless explicitly required and scoped.

## Desktop boundary

Real Ubuntu GUI/browser-login/native desktop work goes to the Ubuntu Desktop VM on Proxmox via its approved runner/control path. Never pretend `@cloudflare/computer` is a GUI desktop.

## @cloudflare/computer

Use as a Cloudflare-hosted agent workspace abstraction for files, Git and execution near Workers. Verify the installed adapter supports each required capability. Heavy native workloads and desktop interaction stay on the external runner fleet.

See [runtime policy](cloudflare-agent-fabric.md) and [manual-only automation](github-actions-manual-only.md).
