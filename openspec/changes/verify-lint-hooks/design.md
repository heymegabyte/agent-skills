## Decision

Assign each staged writer a distinct priority. Keep independent push checks concurrent and history analysis separate.
The logging wrapper preserves command failures and log failures. Only Knip is advisory.
Use the same header expression and generated-message exceptions in the local gate and commitlint.
The pinned adapter formats the prefix before the scope, so guided commits omit the scope. Manual headers still accept scopes.
The existing Action pin checker remains a shared installation dependency.

## Research and coverage

### templates/lint-stack/lefthook.yml

- Lines 1–7. Disable [parallel writers](https://lefthook.dev/configuration/parallel/) and use explicit [priority](https://lefthook.dev/configuration/priority/).
- Lines 8–17. Serialize [Oxlint fixes](https://oxc.rs/docs/guide/usage/linter/cli.html) and [ESLint writes](https://eslint.org/docs/latest/use/command-line-interface).
- Lines 18–22. Run [Prettier](https://prettier.io/docs/cli) after writers and [restage fixes](https://lefthook.dev/configuration/stage_fixed/).
- Lines 23–32. Scope [stylelint](https://stylelint.io/user-guide/cli/) and [Markdown fixes](https://github.com/DavidAnson/markdownlint-cli2) to matching files.
- Lines 33–41. Apply [shfmt](https://github.com/mvdan/sh) before [ShellCheck](https://github.com/koalaman/shellcheck).
- Lines 42–55. Keep [YAML overrides](https://yamllint.readthedocs.io/en/stable/configuration.html) separate from workflow and Dockerfile [globs](https://lefthook.dev/configuration/glob/).
- Lines 56–64. Run [Ruff checks before formatting](https://docs.astral.sh/ruff/integrations/) and finish with the staged check.
- Lines 65–73. Pass the [message file](https://git-scm.com/docs/githooks) using [Lefthook argument escaping](https://lefthook.dev/configuration/run/).
- Lines 74–80. Preserve failures for both required checks, including [jscpd threshold](https://github.com/kucherenko/jscpd) diagnostics.
- Lines 81–85. Keep [Knip output](https://knip.dev/reference/cli) visible with an advisory summary.
- Lines 86–88. Select outgoing workflows using [push files](https://lefthook.dev/configuration/run/).

### templates/lint-stack/scripts/log-check.sh

- Lines 1–10. Validate the label and keep command arguments separate using [Bash positional parameters](https://www.gnu.org/software/bash/manual/html_node/Positional-Parameters.html).
- Lines 11–19. Use a restrictive umask and [noclobber redirection](https://www.gnu.org/software/bash/manual/html_node/Redirections.html) for each invocation.
- Lines 20–22. Request [plain text](https://no-color.org/) and use [pipefail](https://www.gnu.org/software/bash/manual/html_node/Pipelines.html) to retain failures through [tee](https://www.gnu.org/software/coreutils/manual/html_node/tee-invocation.html).

### templates/lint-stack/scripts/gitmoji-enforce.sh

- Lines 1–6. Locate the configuration relative to the installed [commit-msg](https://git-scm.com/docs/githooks) helper.
- Lines 7–12. Pass paths as arguments and [require the local module](https://nodejs.org/api/modules.html) before reading the first line.
- Lines 13–17. Reuse parser exceptions and explain the [emoji prefix](https://gitmoji.dev/specification) on rejection.

### templates/lint-stack/commitlint.config.cjs

- Lines 1–2. Accept [Unicode emoji sequences](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape) and shortcodes before the [conventional header](https://www.conventionalcommits.org/en/v1.0.0/).
- Lines 3–7. Preserve merge, revert and [autosquash](https://git-scm.com/docs/git-commit) messages.
- Lines 8–19. Define explicit [ignores and parser options](https://commitlint.js.org/reference/configuration.html) with three captured fields.
- Lines 20–26. Keep conventional [type, subject and length rules](https://commitlint.js.org/reference/rules.html).

### templates/lint-stack/.czrc

- Lines 1–8. Select the [Commitizen adapter](https://github.com/commitizen/cz-cli) and use [cz-emoji configuration](https://github.com/ngryman/cz-emoji) to skip scope.
- Lines 9–38. Supply emoji-first feature, fix, documentation, refactoring and performance prefixes using [gitmoji](https://gitmoji.dev/specification).
- Lines 39–78. Align the remaining six choices with the [conventional type list](https://commitlint.js.org/reference/rules.html).

### tests/lint-hooks.test.mjs

- Lines 1–28. Use isolated [temporary files](https://nodejs.org/api/fs.html) and [test cleanup](https://nodejs.org/api/test.html).
- Lines 29–42. Bound [child processes](https://nodejs.org/api/child_process.html) and isolate HOME.
- Lines 43–58. Verify [priority assignments](https://lefthook.dev/configuration/priority/) and hook file selectors.
- Lines 59–88. Exercise successful writes, failed commands, invalid labels and failed [pipeline stages](https://www.gnu.org/software/bash/manual/html_node/Pipelines.html).
- Lines 89–112. Cover valid, generated and invalid [commit messages](https://git-scm.com/docs/git-commit) including a spaced filename.
- Lines 113–123. Validate Lefthook and exercise the [loaded parser](https://commitlint.js.org/reference/configuration.html) with an unknown type control.
- Lines 124–148. Drive the [adapter](https://github.com/ngryman/cz-emoji) with synthetic answers and feed its output to both gates.

## Verification

The original files failed all three offline regression groups.
Set LINT_HOOK_NODE_MODULES to an installed template dependency directory to enable both executable controls.
All five groups passed on Node 24 with Lefthook 2.3.2, commitlint 21.3.0 and cz-emoji 1.3.1.
ShellCheck, shfmt and yamllint passed. No hooks were installed or live scans run.
