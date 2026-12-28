## Decision

Use one plan for preview and execution. Finish metadata and output checks before creating backups. Each file is replaced by rename. External tools can still make partial changes and require manual recovery.

## Evidence by section

### bin/install-lint-stack.sh

- Lines 1–6. Resolve the source through links, preserve argument boundaries and return the child exit code. [man7 bash](https://man7.org/linux/man-pages/man1/bash.1.html) [nodejs fs](https://nodejs.org/api/fs.html) [www sh](https://www.shellcheck.net/wiki/SC2086)

### bin/lib/install-lint-stack.mjs

- Lines 1–21. Parse explicit flags and distinguish manager selection from the set of installed executables. [nodejs node](https://nodejs.org/api/util.html) [nodejs core](https://nodejs.org/api/packages.html) [docs pkg](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) [docs lock](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/)
- Lines 22–45. Keep local tools in project scripts. Quote formatter exclusions so backups retain original bytes. [docs npm](https://docs.npmjs.com/cli/v11/using-npm/scripts/) [prettier prettyignore](https://prettier.io/docs/ignore) [github cz](https://github.com/commitizen/cz-cli)
- Lines 46–67. Reject malformed objects and duplicate keys before a round trip could lose fields. [www json](https://www.rfc-editor.org/rfc/rfc8259.html) [github jsonc](https://github.com/microsoft/node-jsonc-parser)
- Lines 68–89. Inspect each parent and write temporary files on the destination filesystem. [nodejs fs](https://nodejs.org/api/fs.html) [git-scm config](https://git-scm.com/docs/gitignore)
- Lines 90–111. Resolve the target and reject inconsistent lockfiles. [nodejs time](https://nodejs.org/api/process.html) [docs pkg](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) [docs lock](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/)
- Lines 112–150. Plan missing files, keep alternatives and avoid changing existing Python metadata. [docs ruff](https://docs.astral.sh/ruff/configuration/) [github docker](https://github.com/hadolint/hadolint) [github md](https://github.com/DavidAnson/markdownlint-cli2) [yamllint yaml](https://yamllint.readthedocs.io/en/stable/configuration.html)
- Lines 151–178. Respect config precedence, declared dependency versions and user scripts. [prettier prettier](https://prettier.io/docs/configuration) [eslint eslint](https://eslint.org/docs/latest/use/configure/configuration-files) [stylelint style](https://stylelint.io/user-guide/configure/) [docs pkg](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/)
- Lines 179–192. Stop before writes in preview and save changed originals under a unique ignored path. [nodejs fs](https://nodejs.org/api/fs.html) [git-scm config](https://git-scm.com/docs/gitignore)
- Lines 193–207. Check tool status. Suppress Lefthook postinstall during dependency installation. The installed 2.3.2 script checks CI and LEFTHOOK together. [nodejs child](https://nodejs.org/api/child_process.html) [docs brew](https://docs.brew.sh/Manpage) [docs install](https://docs.npmjs.com/cli/v11/commands/npm-install/) [bun bun](https://bun.sh/docs/pm/cli/add) [yarnpkg yarn](https://yarnpkg.com/cli/add) [pnpm pnpm](https://pnpm.io/cli/add)
- Lines 208–230. Compare the physical Git root, preserve existing hook files and leave custom paths and templates alone. [git-scm rev](https://git-scm.com/docs/git-rev-parse) [git-scm git](https://git-scm.com/docs/git-config) [git-scm hooks](https://git-scm.com/docs/githooks) [git-scm gitpath](https://git-scm.com/docs/git-worktree) [lefthook lef1](https://lefthook.dev/usage/commands/install)

### tests/lint-bootstrap.test.mjs

- Lines 1–49. Use temporary fixtures, physical paths and fake package tools to exercise relative and symlink entry points. [nodejs test](https://nodejs.org/api/test.html) [nodejs fs](https://nodejs.org/api/fs.html) [nodejs child](https://nodejs.org/api/child_process.html)
- Lines 50–76. Compare preserved originals and repeat setup before explicit replacement. [docs pkg](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) [nodejs fs](https://nodejs.org/api/fs.html)
- Lines 77–97. Reject invalid metadata and redirected destinations without creating config files. [www json](https://www.rfc-editor.org/rfc/rfc8259.html) [github jsonc](https://github.com/microsoft/node-jsonc-parser) [nodejs fs](https://nodejs.org/api/fs.html)
- Lines 98–124. Force package and hook errors and exercise nested Git boundaries. [nodejs child](https://nodejs.org/api/child_process.html) [git-scm rev](https://git-scm.com/docs/git-rev-parse) [git-scm hooks](https://git-scm.com/docs/githooks)
- Lines 125–154. Check a no-write preview, local Git overrides and lockfile recovery. [git-scm git](https://git-scm.com/docs/git-config) [docs lock](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/) [nodejs test](https://nodejs.org/api/test.html)

### templates/lint-stack/dev-dependencies.json

- Lines 1–10. Keep release plugins compatible with the analyzer peer range and test the stable guided adapter. [docs package](https://docs.npmjs.com/cli/v11/commands/npm-view/) [github semrel](https://github.com/momocow/semantic-release-gitmoji) [github czemoji](https://github.com/ngryman/cz-emoji)
- Lines 11–22. Pin ESLint 10 and import-x together. The older import plugin advertised support through ESLint 9. [eslint eslint10](https://eslint.org/docs/latest/use/migrate-to-10.0.0) [github importx](https://github.com/un-ts/eslint-plugin-import-x) [typescript-eslint ts](https://typescript-eslint.io/users/dependency-versions/)
- Lines 23–37. Install the formatter, CSS and parser versions together under strict engine checks. [docs deplock](https://docs.npmjs.com/cli/v11/using-npm/config/) [github stylebase](https://github.com/stylelint/stylelint-config-standard) [github styleorder](https://github.com/kutsan/stylelint-config-clean-order) [typescript-eslint ts](https://typescript-eslint.io/users/dependency-versions/)

### templates/lint-stack/eslint.config.mjs

- Lines 1–23. Use flat plugin exports compatible with ESLint 10. [eslint eslint](https://eslint.org/docs/latest/use/configure/configuration-files) [github importx](https://github.com/un-ts/eslint-plugin-import-x) [eslint eslint10](https://eslint.org/docs/latest/use/migrate-to-10.0.0)
- Lines 24–48. Limit typed parsing to TS under a configured project and place formatting compatibility last. [typescript-eslint eslts](https://typescript-eslint.io/getting-started/typed-linting/) [typescript-eslint ets](https://typescript-eslint.io/users/configs/) [prettier prettier](https://prettier.io/docs/configuration)

### templates/lint-stack/.editorconfig

- Lines 1–20. Keep two spaces by default, four for Python, tabs for make and Markdown whitespace. [editorconfig editor](https://editorconfig.org/) [docs ruff](https://docs.astral.sh/ruff/configuration/)

### templates/lint-stack/.prettierrc.cjs

- Lines 1–28. Retain formatting and prose overrides. Organizing imports can remove unused imports, so review the diff. [prettier prettier](https://prettier.io/docs/configuration) [github prettyp](https://github.com/simonhaenisch/prettier-plugin-organize-imports)

### templates/lint-stack/.stylelintrc.cjs

- Lines 1–11. Retain the CSS baseline, ordering and component overrides and verify a CSS sample. [stylelint style](https://stylelint.io/user-guide/configure/) [github stylebase](https://github.com/stylelint/stylelint-config-standard) [github styleorder](https://github.com/kutsan/stylelint-config-clean-order)

### templates/lint-stack/jscpd.json

- Lines 1–29. Install using the discovered dotfile name, exclude backup copies and preserve the duplicate threshold. [github jscpd](https://github.com/kucherenko/jscpd) [git-scm config](https://git-scm.com/docs/gitignore)

### templates/lint-stack/release.config.cjs

- Lines 1–27. Use built-in note templates and exercise version selection offline for patch, minor and major subjects. Publishing is separate. [semantic-release release](https://semantic-release.gitbook.io/semantic-release/usage/configuration) [github semrel](https://github.com/momocow/semantic-release-gitmoji) [gitmoji emoji2](https://gitmoji.dev/specification)

### templates/lint-stack/README.md

- Lines 1–11. Distinguish manager selection, workspace boundaries and prerequisites. [docs pkg](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) [docs lock](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/) [docs npm](https://docs.npmjs.com/cli/v11/using-npm/scripts/)
- Lines 12–34. Map tools to checks and separate release setup. [oxc ox](https://oxc.rs/docs/guide/usage/linter.html) [yamllint yaml](https://yamllint.readthedocs.io/en/stable/configuration.html) [github shfmt2](https://github.com/mvdan/sh) [github action](https://github.com/rhysd/actionlint) [knip knip](https://knip.dev/reference/cli) [semantic-release release](https://semantic-release.gitbook.io/semantic-release/usage/configuration)
- Lines 35–44. Describe restaging, concurrency and later history review. [lefthook fix](https://lefthook.dev/configuration/stage_fixed) [lefthook par](https://lefthook.dev/configuration/parallel) [lefthook run](https://lefthook.dev/configuration/run)

### commands/install-lint-stack.md

- Lines 1–19. Document flags and side effects of trusted installs. [nodejs node](https://nodejs.org/api/util.html) [docs install](https://docs.npmjs.com/cli/v11/commands/npm-install/) [docs brew](https://docs.brew.sh/Manpage)
- Lines 20–35. Explain setup order, hook ownership, verification and recovery. [git-scm rev](https://git-scm.com/docs/git-rev-parse) [git-scm git](https://git-scm.com/docs/git-config) [git-scm hooks](https://git-scm.com/docs/githooks) [github cz](https://github.com/commitizen/cz-cli)
- Lines 36–43. Require examples and tests before distributing new rules. [semgrep rules](https://semgrep.dev/docs/writing-rules/testing-rules) [nodejs test](https://nodejs.org/api/test.html)

### rules/lint-doctrine.md

- Lines 1–52. Align review metadata and dependency guidance with the installed parser and plugin chain. [eslint eslint10](https://eslint.org/docs/latest/use/migrate-to-10.0.0) [typescript-eslint ts](https://typescript-eslint.io/users/dependency-versions/) [github importx](https://github.com/un-ts/eslint-plugin-import-x) [prettier prettier](https://prettier.io/docs/configuration) [stylelint style](https://stylelint.io/user-guide/configure/)
- Lines 67–97. Replace stale package counts, concurrent fixers and implicit history generation with the verified workflow. [github czemoji](https://github.com/ngryman/cz-emoji) [commitlint lint](https://commitlint.js.org/reference/configuration.html) [semantic-release release](https://semantic-release.gitbook.io/semantic-release/usage/configuration) [lefthook par](https://lefthook.dev/configuration/parallel) [lefthook order](https://lefthook.dev/configuration/priority)

### package.json

- Lines 61–61. Register the seven regression suites in the catalog checks. [nodejs test](https://nodejs.org/api/test.html) [docs npm](https://docs.npmjs.com/cli/v11/using-npm/scripts/)
- Lines 146–148. Include both command guides linked by the shipped template. [docs pkg](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) [docs pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/)

### bin/check-package-closure.mjs

- Lines 87–94. Require the bootstrap entry points, guides, configs and helpers in the archive comparison. [docs pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/) [nodejs fs](https://nodejs.org/api/fs.html)

### llms.txt

- Lines 3–3. Count the pin manifest and logging helper alongside the other tracked templates. [docs pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/) [docs pkg](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/)

## External boundary

The npm fixture used an offline cache after dependency resolution. Other manager and Homebrew behavior relies on subprocess fixtures or documentation. No user project, remote Git hook, publishing destination or external scanner was exercised.
