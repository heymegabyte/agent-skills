---
name: "terminal-styling"
priority: 2
pack: "infra"
triggers:
  - "gum"
  - "echo"
  - "terminal"
  - "cli"
  - "shell script"
  - "bash script"
  - "tui"
  - "styling"
  - "spinner"
  - "go cli"
  - "aid"
  - "install.doctor"
last_reviewed: 2026-12-21
superseded_by: null
---

# Native Go CLIs and Enhanced Terminal Styling

Build new CLIs in native Go. Use the established Charm presentation layer for human interaction and preserve the command's machine interface.

## Native CLI standard

- Use **Cobra** for command structure and evaluate **Fang** for polished help, errors, completions, versions and manpages. Keep Fang behind the presentation layer; check its current stability and pin a compatible release.
- Build gorgeous, branded, keyboard-accessible human interfaces with **Bubble Tea, Bubbles and Lip Gloss**. Use **Huh** for attractive setup/auth/configuration forms and **Gum** for existing Bash prompts. Prefer maintained components to hand-written terminal controls.
- Use current compatible Charm major versions together. For v2 APIs, follow the upstream `charm.land/.../v2` migration guides; do not mix old tutorial imports with new types.
- Keep command execution separate from TUI rendering. Provide stable exit codes, `--json`, explicit noninteractive operation, context cancellation and timeouts. Machine results go to stdout; human progress/diagnostics go to stderr. Respect TTY detection, `NO_COLOR`, terminal width and accessible/plain output.
- Render runbooks and reports with **Glamour** inside Go and **Glow** as a standalone viewer. Retain a plain Markdown fallback.
- Reuse the official Cloudflare Go SDK, existing vendor CLIs, **Task**, **GoReleaser**, and **restic/rclone** where their features fit. Add Koanf or a database driver only for a concrete configuration/state need; do not import the entire ecosystem into every binary.
- Validate actual command behavior: non-TTY pipelines, JSON/exit codes, cancellation, credential handling and supported OS builds. Use targeted Go tests/testscript and compatible TUI tests; VHS demos are supporting evidence, not proof of business correctness.
- Go is the native CLI choice, not a requirement to compile the CLI or Charm stack to WASM. Rust/WASM selection follows `05-architecture-and-stack/SKILL.md`.

## Shell output

- Prefer the trusted installed `emdash_*` helper or `gum log` for human-facing scripts. Do not depend on a developer's home directory in a release.
- Check helper availability before use. Source only approved, readable files from trusted locations. Never load a style file from untrusted project input.
- Keep stdout clean for protocol messages and structured data. Route human progress to stderr, including output from fallback helpers.
- Respect nonempty `NO_COLOR`, noninteractive output and terminal width. Keep scripts usable with no styling library or hook installed.

## Optional status helper

```bash
reportStatus() {
  if declare -F emdash_info >/dev/null; then
    emdash_info "$1" >&2
  else
    printf '%s\n' "$1" >&2
  fi
}
```

- Use the fixed format in this fallback so a message cannot supply formatting directives. Never include credentials or raw external control sequences.
- Keep the operation's status independent of rendering. Capture the command exit code before reporting and return it unchanged.

## Installed helpers

- Verify the local `~/.claude/hooks/style.sh` implementation. Its presence and any PostToolUse enforcement depend on the active client.
- `emdash_header`, `emdash_log`, `emdash_info`, `emdash_warn`, `emdash_success` and `emdash_error` format status. Check the destination stream.
- `emdash_confirm` can return success on noninteractive input. Never use that result as proof of consent. Check scope and explicit authorization first.
- Use `emdash_input` and `emdash_choose` only for interactive value selection. Never pass a password on the command line.
- `emdash_spin` wraps commands and `emdash_md` displays Markdown. Bypass presentation wrappers for byte-sensitive output.

## Charm ecosystem (use each for its purpose)

| Component | Use when needed |
|---|---|
| Bubble Tea / Bubbles / Lip Gloss | Stateful TUI, reusable widgets, shared theme/layout |
| Huh / Gum | Go forms and shell prompts, with accessible/noninteractive alternatives |
| Glamour / Glow | Embedded Markdown rendering and standalone runbooks |
| Log | Human diagnostics; use its `slog` integration and structured output when appropriate |
| Fang | Presentation wrapper around Cobra; verify current stability |
| Harmonica | Small purposeful animations; do not delay work for visual effects |
| VHS / Freeze | Reproducible terminal demos and code/output images |
| Wish / Wishlist | SSH application or host directory only when that surface is required |
| Soft Serve / Pop | Optional Git service or SMTP client; reuse existing GitHub/Stalwart services |
| Crush | Optional existing AI terminal client; preserve approved OpenCode/orchestrator choices |
| Skate | Optional local shell state; not a secrets service or synchronized configuration authority |

**Retired defaults:** Mods was archived on 2026-03-09 in favor of Crush (`crush run`). Charm Cloud sunset on 2024-11-29; current Skate/Glow do not provide its former synchronization. Never reintroduce those retired services from old examples.

## AID product client

- Extend the existing **`aid` entrypoint**; do not introduce a separate `mb` portfolio CLI. Preserve its **OpenCode** integration and use the approved **desktop.tools-compatible endpoint/model**, predominantly DeepSeek. Do not replace it with Crush or silently change existing fleet provider routes.
- Keep `aid --help`, version, and known command parsing deterministic and available offline. Route unknown positional natural language (for example, `aid tell me whats the hostname`) through the configured AI and typed local tools; malformed flags remain normal CLI errors. Never treat generated shell text as an automatically authorized action.
- Compile the production base URL, stable public model alias and public OAuth client ID into the release. Select the backing provider/model on the service side; users should not configure provider keys. Pin and verify the OpenCode authentication adapter, including access-token renewal during long sessions.
- Make login browser/device OAuth in the style of `gh auth login`, with user-scoped application sessions. Keep provider secrets on the backend; never ship a shared provider/API key in a binary, generated config or public install script. Keep official Claude/Codex subscription credentials with their own CLIs.
- Install the configured **per-user daemon** during setup, with visible status and pause/uninstall controls. Use native OS capture permissions and a user-session process where required; installing the service does not itself grant capture or tool permissions. Keep refresh credentials in the supported OS credential broker and use protected local IPC.
- Treat **install.doctor's configuration repository** as the desired-configuration source; `aid` applies the selected version and reports the observed state. Resolve the real repository/endpoint from project configuration before changing it.
- Default capture to off. Before enabling a source, show exactly what it can read, where data travels, retention and deletion controls.
- Respect explicit opt-in, exclusions and revocation per source. Avoid collecting sensitive surfaces. Discard unsafe input before persistence, logging or upload.
- **aidl.ink owns monitoring and user-visible settings.** Version watched roots/exclusions, clipboard intake, screenshot cadence/triggers, supported app/display scope, raw-image/text/meaning retention, processing/upload mode and resource budgets. Show desired versus applied configuration, the public model alias, authentication, capture state and errors; provider selection is operator-controlled. Reuse that product's existing reporting path rather than inventing a separate telemetry CLI.
- After the owner enables clipboard prompt capture, ingest prompts automatically without requiring `aid:` markers or confirmation for every capture. Provide visible capture state and pause/disable controls. Optional screenshots are separately configurable and require native OS permissions; do not bypass them or enable capture merely by installing the CLI.
- Build the local MCP bridge with the **official Go MCP SDK**: `aid mcp serve` uses stdio and forwards granted tools/resources over protected daemon IPC. Keep diagnostics off protocol stdout. Remote access uses an authenticated service and the device's outbound connection; enforce device/path/action grants in handlers and keep observed clipboard/screenshot content separate from executable authority.
- Preserve the internal subscription/direct-DeepSeek policy outside this explicitly approved product-client path; see `[[agent-provider-policy]]`.

## Optional local tools

- **fzf** — fuzzy pick (files, branches, choices) instead of hand-rolled menus.
- **bat** — `cat` with syntax highlight + line numbers. **eza** — `ls` with icons/git/tree.
- **delta** — beautiful `git diff`/`grep` pager. **rg** (ripgrep) over `grep`; **fd** over `find`.
- **jq** / **fx** — JSON query/interactive-explore. **yq** — YAML. **sd** — simpler `sed`.
- **dust** — `du` tree · **procs** — `ps` · **zoxide** — smart `cd` · **hyperfine** — benchmark · **dog** — `dig` · **btop** — top.
- Rule of thumb: if a modern CLI renders the same data more legibly, reach for it — but always **detect + fall back** (`command -v X`), never hard-require an optional tool in a script that must run in CI.

## Fallback discipline

- Test with missing optional tools, redirected input, a narrow terminal, disabled color, cancelled prompts and a failing child command.
- For required values in unattended runs, accept documented flags or protected configuration. If input or required authorization is absent, fail clearly.
- For generated project scripts, bundle the fallback and test it outside the authoring machine. Prefer the shared black and cyan theme on capable displays.

## Cross-links

- [Code style](code-style.md) and [verification](verification-loop.md) govern script conventions and release checks.
- [Provider policy](agent-provider-policy.md) separates subscription clients from applications. [Dual-reader artifacts](dual-reader-artifacts.md) covers output contracts.

## Upstream references

[Charm v2](https://charm.land/blog/v2/) · [Fang migration](https://github.com/charmbracelet/fang/blob/main/UPGRADE_GUIDE_V2.md) · [Mods retirement](https://github.com/charmbracelet/mods) · [Charm Cloud retirement](https://github.com/charmbracelet/charm) · [Cobra](https://github.com/spf13/cobra). Recheck versions and maintenance before adoption.
