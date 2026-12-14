# Diagnostic evidence

- Use [Node argument parsing](https://nodejs.org/api/util.html#utilparseargsconfig) and [exit codes](https://nodejs.org/api/process.html#processexitcode) for a stable CLI. JSON takes precedence over quiet.
- Inspect the [plugin manifest](https://code.claude.com/docs/en/plugins/manifest-reference#hooks) independently of [user settings and overrides](https://code.claude.com/docs/en/hooks). Verify exact shipped targets, quote script paths and never run configured commands.
- Check metadata and source equality in a [read-only SQLite connection](https://docs.python.org/3/library/sqlite3.html#how-to-work-with-sqlite-uris) with a consistent snapshot and [quick_check](https://sqlite.org/pragma.html#pragma_quick_check).
- Count regular files using [filesystem metadata](https://nodejs.org/api/fs.html). Skip symbolic links. Reject missing and future update times and avoid [ambiguous date formats](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Use bounded [argument arrays](https://nodejs.org/api/child_process.html) for structured link reports and [NUL-delimited Git status](https://git-scm.com/docs/git-status). Keep child output and local settings out of diagnostics.
- One owner integrates the CLI, SQLite evidence and acceptance tests because the meaning of a passing diagnostic depends on all three. A separate reviewer checked the client contract.
