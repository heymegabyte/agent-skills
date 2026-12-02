# Native fallback verification

A matched Ubuntu test started OpenCode 1.19.5 through the managed DeepSeek launchers from revisions `1a25887e` and `1dd2e4df`. Both used the same pinned Context Mode 2.2.4 bundle, private homes and version-matched dependencies. Both set opt-in RTK with `RTK_DISABLED=1`, supplied the independent permission overlay, and disabled project configuration. The OpenCode services listened on loopback only.

The old launcher's native tool inventory exposed zero Context Mode tools. The fixed launcher exposed exactly `ctx_doctor`, `ctx_index`, `ctx_resume`, `ctx_search` and `ctx_stats`. Neither launcher created an RTK recovery directory. Both services stopped after the inventory check. The provider credential was an inert fixture value, and no inference or registered Paperclip run was requested.
