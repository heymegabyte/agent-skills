## Decisions

- One owner checks the local CLI implementations against upstream documentation. Client status, generated files and live outcomes require separate evidence.
- Keep migration inspection inside an isolated parent directory. Report conflicts in Cloudflare policy before writes. No account, service or fleet changes.
- Shared source fixes for conflicting cache rules require a separate change with tests for overlapping paths, existing rules and immutable assets.
