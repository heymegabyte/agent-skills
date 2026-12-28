## Run identity

- [GitHub variables](https://docs.github.com/en/actions/reference/workflows-and-actions/variables) define a stable run ID across attempts in a repository.
- [GitHub CLI](https://cli.github.com/manual/gh_run_list) exposes databaseId, status, conclusion and creation time. Keep the creation time as the age anchor.
- Match the repository prefix, run and attempt in fleet.py. Support the earlier bare attempt, the process suffix and the current process plus UUID suffix from 84fb66cd.
- Keep local turns separate until GitHub provides a valid workflow observation. A single failed turn cannot establish the final outcome of the workflow.
- Pending and requested runs leave a streak unchanged. Startup failures count alongside failures and timeouts. A stale outcome breaks the streak.

## Observation bounds

- [Python datetime](https://docs.python.org/3/library/datetime.html#datetime.datetime.astimezone) interprets naive input in the local timezone. Require an explicit offset as supplied by fleet.now and GitHub.
- Ignore malformed individual records and files removed during collection. Keep the report schema, read-only behavior and ten-entry limit.
- Verify with synthetic receipts and mocked CLI responses. This change has no live dependencies.
