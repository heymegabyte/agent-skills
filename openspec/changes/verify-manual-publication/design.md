## Reviewed sections

### .github/workflows/publish.yml

- Lines 1–11 reserve [manual dispatch](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow) for an approved exception. No user inputs, secrets, writes or release jobs. Keep Actions disabled.
- Lines 12–24 and 81–93 run two independent jobs. Check the pinned [checkout](https://github.com/actions/checkout/commit/3d3c42e5aac5ba805825da76410c181273ba90b1) and [Node setup](https://github.com/actions/setup-node/commit/820762786026740c76f36085b0efc47a31fe5020) revisions on upgrade. Disable credential persistence and caching.
- Lines 25–36 isolate [PyYAML](https://pypi.org/project/PyYAML/) in a [virtual environment](https://docs.python.org/3/library/venv.html) before checking metadata and routing.
- Lines 37–45 use [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/) with scripts disabled before package and integration checks. Dependency installation can require a network connection.
- Lines 46–62 check generated surfaces against HEAD and exercise publication and fleet fixtures with [native TypeScript](https://nodejs.org/api/typescript.html).
- Lines 64–79 retain pack, platform, [unittest](https://docs.python.org/3/library/unittest.html) and submodule checks. Reuse the local indexed count gate to handle repeated README totals.
- Lines 94–105 verify [action pins](https://docs.github.com/en/actions/reference/security/secure-use) and lint YAML with isolated [yamllint](https://pypi.org/project/yamllint/1.37.1/).
- Lines 107–115 pin [markdownlint](https://github.com/DavidAnson/markdownlint-cli2/releases/tag/v0.18.1) and [Prettier](https://prettier.io/docs/cli) in check mode.
- Lines 117–130 retain [ShellCheck](https://www.shellcheck.net/) warning severity, [shfmt](https://github.com/mvdan/sh) diffs and [actionlint](https://github.com/rhysd/actionlint) across workflows.

### tests/manual-publication.test.mjs

- Lines 1–23 parse without running commands from the workflow. [PyYAML BaseLoader](https://pyyaml.org/wiki/PyYAMLDocumentation) preserves the literal event key.
- Lines 25–112 test [workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) boundaries and required checks with duplicate-key, event, permission, publication and missing-step controls. The tests check common regressions. Shell semantics still require review.

### tests/publish-policy-generation.test.ts

- Lines 1–57 retain [Node tests](https://nodejs.org/api/test.html) for managed-block preservation, YAML parsing and all 32 targets. Require check mode against the selected revision.

## Independent release record

Source revision `d809f1b5934d8c4c4178975686c4cc0c5e4f1817`, original workflow lines below. Retain the historical file in Git for exact commands. No release or runner configuration is changed remotely.

- Lines 1–122 ran validation on [push, pull request and version tags](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) for main/master and v* tags. Run both current job command lists independently on each applicable revision, including PRs. Set GITHUB_WORKSPACE to the checkout, activate the Python environment locally and use Node 24.
- Lines 123–183 synchronized plugin versions, managed instructions, llms-full.txt and Codex skills after branch pushes. On an approved independent runner, compare plugin versions with package.json, project with gen-harness-manifests.mjs against the reviewed SHA, rebuild the concatenated index and run gen-codex-skills.mjs. Review the generated diff and rerun checks before integration.
- Lines 184–200 used NPM_TOKEN for [npm publication](https://docs.npmjs.com/cli/v11/commands/npm-publish/). For authorized version tags, confirm package and tag match, install locked production dependencies and inspect the packed files before public publication.
- Lines 201–220 used github.token with contents write for [GitHub Releases](https://cli.github.com/manual/gh_release_create). Verify the existing tag and choose the previous release explicitly for generated notes.
- Lines 221–237 used OIDC for [Deno publication](https://docs.deno.com/runtime/reference/cli/publish/). Verify jsr.json version and exports and require a successful dry run before a separately authorized JSR release.
- Lines 238–248 ignored Continue failures using CONTINUE_HUB_TOKEN. The [Continue CLI](https://docs.continue.dev/cli/quickstart) does not establish support for the old rules-cli command. Require verified tooling and a destination receipt.
- Lines 249–263 used github.token with contents and packages write. Confirm the intended distribution path against [gh skill](https://cli.github.com/manual/gh_skill) before any publication. The historical extension command alone does not prove support.

Keep each destination independent. Preserve revision, runner, timestamps, commands, exit codes and redacted receipts in the release record. Missing or failed required checks block release. Reconcile uncertain results before retries. Before live cutover, verify all replacement commands and a known failure at the same revision per [manual policy](../../../rules/github-actions-manual-only.md). Offline tests cover only this change.
