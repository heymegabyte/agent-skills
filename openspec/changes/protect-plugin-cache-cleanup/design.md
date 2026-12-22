## Decisions

- Codex owns destructive-operation safety. Follow the [plugin lifecycle](https://code.claude.com/docs/en/plugins/install) and inspect the installed CLI JSON format.
- Preserve every scope in the local v2 registry and CLI list. A disabled plugin still needs its installed version.
- Use a seven-day grace period consistent with temporary plugin cleanup. Require a matching name and version in the old manifest.
- Reject unexpected configuration and linked ancestors. Use descriptor-relative operations and recheck state before removal. No live deletion in tests.
