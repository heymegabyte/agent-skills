## Decisions

- Codex owns this credential handling change. Use the [Python getpass contract](https://docs.python.org/3/library/getpass.html) and treat fallback warnings as failures.
- Pin directory handles, stage files privately and publish with exclusive hard links. Roll back only entries that still identify our files.
- Publish credentials before configuration. Sudden power loss may leave an unreferenced credential file requiring operator review.
- Preserve [Universal Auth](https://infisical.com/docs/documentation/platform/identities/universal-auth) field names and explicit rotation. Trust the operator to choose the service origin.
- Exercise linked launchers and terminal echo with isolated homes, synthetic values and no provider calls.
