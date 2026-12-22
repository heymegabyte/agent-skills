# Lint stack installation

Run `bash ~/.agentskills/bin/install-lint-stack.sh "<project-dir>" --dry-run` with Node 24 and the installed catalog dependencies.
Remove `--dry-run` to apply. See [the command guide](../../commands/install-lint-stack.md) for flags and recovery.

- Node projects use the declared package manager or a project lockfile, then npm if neither is present. Conflicting managers stop setup.
- The installer adds missing versions from `dev-dependencies.json`. Package managers can run lifecycle scripts. Use trusted projects and review the resulting lockfile.
- Existing configs, scripts, declared dependencies, hooks and commit templates take precedence. Use `--replace` for matching managed files and scripts.
- Run at the workspace root for shared dependencies. A nested package can still change a workspace lockfile outside its own backup.
- The installer copies language configs for non-Node projects. Enable the full hook set only after provisioning the required Node and system tools.
- The generated automation scripts for audit, recap, SHA pinning and lint history expect the shared installation at `~/.agentskills`.

## What's wired

| Concern | Tool | Config | Stage |
|--|--|--|--|
| TS/JS speed | oxlint | n/a (zero-config) | pre-commit |
| TS/JS depth | ESLint 10 flat config (self-contained, `@megabyte/eslint-config`-inspired) | `eslint.config.mjs` | pre-commit |
| Format | Prettier 3 (self-contained, `prettier-config-sexy-mode`-inspired) | `.prettierrc.cjs` | pre-commit |
| CSS | Stylelint 16 (self-contained, `stylelint-config-so-pretty`-inspired) | `.stylelintrc.cjs` | pre-commit |
| Markdown | markdownlint-cli2 (Brian-voice relaxed) | `.markdownlint.jsonc` | pre-commit |
| YAML | yamllint relaxed | hook uses inline `-d`, standalone uses `.yamllint.yml` | pre-commit |
| GH Actions | actionlint | n/a | pre-commit |
| Dockerfile | hadolint | `.hadolint.yaml` | pre-commit |
| Bash bug | shellcheck `-x -S warning` | inline directives | pre-commit |
| Bash format | shfmt `-i 2 -ci -bn` | n/a | pre-commit |
| Python | ruff check and format | hook selects E,F,W,UP | pre-commit |
| Secrets | gitleaks (pre-commit) + trufflehog `--only-verified` (pre-push) | n/a | both |
| Duplicates | jscpd ≤1% | `.jscpd.json` | pre-push |
| Dead code | knip | n/a (zero-config) | pre-push (warn) |
| Code intel | semgrep `auto` + custom Brian rules | `.semgrep/baseline.yml` | pre-push |
| Commits | commitizen + `cz-emoji` (emoji-mandatory) | `.czrc` + `commitlint.config.cjs` | commit-msg |
| Release | semantic-release + `semantic-release-gitmoji` | `release.config.cjs` | separate release |

## Verify Semgrep locally

- Run `python3 -B tests/semgrep-templates.test.py` in the source checkout with PyYAML and Semgrep installed. Without the engine, only the rule inventory runs.
- The installer copies the baseline and custom rules into `.semgrep/`. Run `semgrep scan --strict --metrics=off --config .semgrep` in the target project to check local configuration.
- The pre-push hook also requests `auto` rules and uses `--error`. A finding can block the push. Review the [CLI options](https://semgrep.dev/docs/cli-reference) before enabling remote selection.
- The standalone `templates/semgrep-rules/emdash-base.yaml` includes an informational health-route match. Run it separately from the blocking hook.
- Body checks flag direct JSON reads in inline asynchronous POST, PUT and PATCH handlers. They cannot prove validation coverage in named handlers or middleware.
- The type rule checks explicit annotations and assertions. The credential rules identify possible literals and require human review. Keep source excerpts private.

## Mandate

- Pre-commit fixers run in order. Isolate partially staged files before running writers. Inspect the resulting commit tree against tested content after hooks finish. Rerun affected checks when writers change it.
- For guided commits use `npm run commit` in npm projects. Use an emoji and a conventional type for ordinary manual messages.
- Independent pre-push checks run concurrently. Some require network access. Review service and data handling settings before enabling them.
- Run lint history analysis separately after writers finish. Local reports and backups can contain private project data.

- Standalone Hadolint uses the configured registry list and warning threshold. Review version pinning separately for production builds.

## Cross-link

See [lint doctrine](../../rules/lint-doctrine.md) for shared policy and [history review](../../commands/improve-lint.md) for proposal handling.
