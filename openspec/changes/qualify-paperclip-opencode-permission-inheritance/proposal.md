# Qualify Paperclip OpenCode wrapper permission inheritance

A read-only Ubuntu inventory check found that both remaining paused wrapper candidates have `dangerouslySkipPermissions=false`. The `opencode-canary` wrapper supplies a blanket deny, while the `opencode` wrapper supplies a default deny with scoped read and edit exceptions. Neither declares an explicit Bash allowance.

The real OpenCode `debug config` command under the canary wrapper exited zero and referenced the RTK plugin. Its resolved permission object also contained explicit Bash, edit, and external-directory allowances alongside the wildcard deny. The other wrapper exited 1 before returning a usable effective configuration. Those results establish a configuration discrepancy and a separate startup blocker. No model or Bash task was dispatched under either wrapper.

High priority for qualifying paused Paperclip workers safely. The owning implementation should reproduce configuration resolution in the Paperclip launch context, identify the source of the explicit allowances and precedence, and confirm the expected rules with the worker owner. Preserve model routes, existing pause state, and approved permissions. Prove denied commands stay denied in a real scope before an eligible read-only canary is attempted. Track verified execution identities separately from missing fixtures and Bash-denied profiles.
