## Decisions

- Keep the [systemd oneshot](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html) timer and atomic report shape. A deliberate deferral succeeds. A failed stage exits with code one.
- Refresh existing local links and search on dirty attached checkouts. Skip both if detached or if the checkout changes during fetch.
- Resolve the fetched tracking tip before merging. Compare the resulting revision with that tip to identify a locally ahead branch.
- Cap fetch duration at 120 seconds. Avoid recording Git diagnostics or remote paths. No scheduling, resets or live updates in tests.

## Limits

- Branch and worktree rechecks reduce races but cannot lock out concurrent editors. Git protects conflicting edits during the fast-forward.
