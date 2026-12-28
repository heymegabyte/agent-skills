---
name: improve-lint
description: Review recurring lint rule IDs from the last 30 days. Reports are local by default. Use --auto-draft only when explicitly requested.
argument-hint: "[--json] [--auto-draft] [project-dir]"
user-invocable: true
---

# /improve-lint

Run the Bash command with Python 3.8+ available. Default to the current project.

```bash
bash ~/.agentskills/bin/lint-auto-improve.sh
bash ~/.agentskills/bin/lint-auto-improve.sh --json "/path/to/project"
npm run lint:improve
```

The npm alias requires the installed lint stack. Supply only the arguments requested by the user.

## Local review

- Read direct regular `.lint-history/*.log` files modified in the preceding 30 days. Nested logs, links, Knip and jscpd reports are excluded from matching.
- Count one recognized ID per line. Supported text includes plugin IDs in the last column, hyphenated ESLint rule IDs on diagnostic lines, Semgrep arrow headings and ShellCheck IDs.
- Review up to 20 IDs with at least three hits each, ordered by descending count then ID. Counts include repeated runs.
- Find the timestamped Markdown report under `.lint-history/proposals/`. Each run uses a unique suffix. No qualifying IDs means no new file.
- Use `--json` for `meta`, `proposals` and `summary` on stdout. Empty results have zero total, empty paths and an empty array. Diagnostics go to stderr.

## Optional drafting

- Only an explicit `--auto-draft` request sends the top ID in a prompt through `bin/opencode-deepseek.sh`. The script passes no log contents.
- Review the YAML in the proposals directory. If Semgrep is installed, the script attempts validation. Failed checks leave a `.yml.invalid` file.
- Check `summary.draft_validated` and read the file before using it. Provider failures leave the local proposal available.

## Before adoption

Review existing coverage and test positive and negative examples. Keep proposed rules outside active rule directories until approved.
After approval, follow `rules/lint-doctrine.md` for adoption and incident documentation. This command never installs, commits or publishes rules.
