## Why

- The periodic oneshot service reports success even when Git, link setup or indexing fails. The state file can contain raw exception details.
- A detached checkout lacks an update branch. A deleted remote branch can leave a stale tracking ref after an unqualified fetch.

## What Changes

- Return nonzero for operational failures and record a fixed stage message. Defer detached checkouts and preserve local edits.
- Fetch the explicit current branch, recheck checkout state and allow only a fast-forward that preserves ignored files.
