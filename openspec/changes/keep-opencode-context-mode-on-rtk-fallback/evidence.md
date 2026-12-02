# Native fallback verification

A matched Ubuntu test started OpenCode 1.19.5 through the managed DeepSeek launchers from revisions `1a25887e` and `1dd2e4df`. Both used the same pinned Context Mode 2.2.4 bundle, private homes and version-matched dependencies. Both set opt-in RTK with `RTK_DISABLED=1`, supplied the independent permission overlay, and disabled project configuration. The OpenCode services listened on loopback only.

The old launcher's native tool inventory exposed zero Context Mode tools. The fixed launcher exposed exactly `ctx_doctor`, `ctx_index`, `ctx_resume`, `ctx_search` and `ctx_stats`. Neither launcher created an RTK recovery directory. Both services stopped after the inventory check. The provider credential was an inert fixture value, and no inference or registered Paperclip run was requested.

## Installed checkout audit

The Mac checkout fast-forwarded to `0cea88a9`. Its provider routing regression test in `tests/opencode-deepseek-launcher.test.ts` passed (1 test).

The reachable Ubuntu (`0de44b6d`), Legion (`e1c56935`) and OMEN (`e1c56935`) checkouts all have a locally modified `bin/opencode-deepseek.sh` with blob ID `e758f124bf44f5bb7046c398240b05f2b02339e4`. The published launcher's blob ID is `e0832d97b46256dd59ddeaec4f5c6f76a92cd608`. All three lack `control-plane/context-opencode.mjs` in the audited checkout. Updating these checkouts requires reconciling the live launcher edits and identifying their callers before promoting a replacement. The Ubuntu loopback result above verifies the fix in an isolated checkout.
