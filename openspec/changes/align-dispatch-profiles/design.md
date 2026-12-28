## Decisions

- Keep native tool lists separate from runtime authorization. A [Cua grant](https://cua.ai/docs/cua-driver/guides/permissions) is scoped and can expire.
- Dispatch desktop tools to the safety rule. Route browser operations to both safety and browser selection guidance. Require complete server delimiters to avoid near matches.
- Preserve the [headless test workflow](https://developers.cloudflare.com/browser-run/playwright/) and prefer an explicitly authorized existing session only for work that needs its state.
- Keep one accountable owner per change. A [Git worktree](https://git-scm.com/docs/git-worktree) separates checkouts while shared resources still require coordination.

## Verification

Run synthetic tool calls against a temporary offline index. Check route selection, nonmatching server names, profile grants, alias identity, generated descriptions and full catalog behavior. Do not attach to a user session.
