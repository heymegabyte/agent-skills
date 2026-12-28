## Independent operation

Keep Actions disabled. Follow the [manual exception procedure](../../../rules/github-actions-manual-only.md) for isolated approved dispatch only. [Workflow events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) differ from repository settings. No live scheduler, access grant, activation or external notification is part of this change.

The baseline is `d809f1b5934d8c4c4178975686c4cc0c5e4f1817`. For routine runs use a clean checkout of the exact revision on an approved independent runner. Follow the commands below and their corresponding YAML blocks. Use Node 24, Python 3, jq, Bash and a fresh RUNNER_TEMP. Record runner, revision, command, UTC times, exit status and redacted report location. Require each applicable check and a known failure on the same revision before live cutover. Missing prerequisites block release.

### .github/workflows/control-plane-tests.yml

- Lines 1–37 preserve the hosted runner choices and five [unittest modules](https://docs.python.org/3/library/unittest.html). Run line 36 from control-plane on every relevant push and PR.
- Lines 38–84 keep [isolated npm tools](https://docs.npmjs.com/cli/v11/commands/npm-install/), RTK setup, routing, doctor, output contract, adapter, telemetry and launcher checks. Use installed ripgrep and execute the command blocks from the repository root.
- Lines 85–124 verify optional candidate staging, activation isolation and rollback in disposable paths. Preserve pinned inputs and run only on explicit request.
- Include changes to control-plane, RTK bootstrap, adapters, rotation tests, telemetry, OpenCode launcher and tests, Paperclip stdio runner and this file. Exact legacy paths are in baseline lines 16–38.

### .github/workflows/deep-check.yml

- Lines 1–30 run `bash bin/deep-check-knip-jscpd.sh --repo . --mode jscpd --out "$RUNNER_TEMP/deep-check"` independently, monthly (jscpd clone-dup baseline per PLAYBOOK §7). Review-only: jscpd runs with no `--threshold`, so it never fails on duplication; the step exits non-zero only if the tool itself fails to run. The self-baseline reference at adoption was ~12.64% clone-dup across this repo (vendored mcp-servers + skill boilerplate — review-before-dedup, not a gate).
- Lines 31–36 retain 30-day [artifact retention](https://github.com/actions/upload-artifact) for the dated raw reports. Cross-repo knip against `theme.tools` stays an operator-local invocation of the same script (`--repo <path>`), because knip resolves the target's installed deps that a bare checkout here lacks. Do not add a `--threshold` or auto-delete; dedup decisions require review (one-canonical-seam).

### .github/workflows/doc-urls-check.yml

- Lines 1–27 retain Monday 10:23 UTC as the independent monitoring cadence. Run `bash bin/check-doc-urls.sh --json`. Require zero exit and zero failures. Treat 4xx as skipped and network failures or 5xx as failures.
- Lines 28–36 retain [reports](https://github.com/actions/upload-artifact) for 30 days. Review failures against the owning rule. Issue updates require separate authorization.

### .github/workflows/pricing-check.yml

- Lines 1–27 run `bash bin/check-pricing.sh --json` independently Mondays at 11:41 UTC. Verify [jq exit status](https://jqlang.org/manual/) and script outcome. Prices older than 90 days fail. Unannotated prices remain advisory.
- Lines 28–36 preserve 30-day [artifact retention](https://github.com/actions/upload-artifact). Recheck vendor sources before updating annotations. Do not automatically create or close issues.

### .github/workflows/run-the-loop.yml

- Lines 1–48 preserve [workflow_call](https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows) because control-plane/update-callers.py pins this interface. The only job requires the [caller event](https://docs.github.com/en/actions/reference/workflows-and-actions/contexts) to be manual dispatch. It retains the legacy runner selector and host access. Keep disabled unless isolated and reviewed.
- Lines 49–98 check identity, immutable revision, [checkout](https://github.com/actions/checkout) and RTK readiness. Use a trusted independent host with the exact shared revision and `python3 control-plane/rtk-doctor.py --cache`.
- Lines 99–127 separate disposable readiness, approved canary and authorized fleet execution. Use [fleet procedures](../../../control-plane/FLEET.md) independently. Never run an agent turn for routine validation.
- Lines 128–173 finalize status and costs, preserve [summaries](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands) and retain applicable records for 90 days. Missing records require reconciliation.

### .github/workflows/supply-chain-pr-comment.yml

- Lines 1–38 retain existing pinned checks for independent review on main and master PR revisions. Use the approved local audit procedure from baseline lines 21–50 and record each result privately.
- Lines 39–52 use [step outcomes](https://docs.github.com/en/actions/reference/workflows-and-actions/contexts#steps-context) and require valid successful JSON. Remove comment writes and implicit PR context. Any failed required check blocks release.

### .github/workflows/validate-manifests.yml

- Lines 1–47 use [Ajv draft 2020](https://ajv.js.org/packages/ajv-cli.html) and [formats](https://ajv.js.org/packages/ajv-formats.html) once per required manifest. On main changes and PRs affecting manifests, schemas, MCP entry points, validator or baselines, install dependencies as shown and add the temporary tool bin directory to PATH.
- Lines 48–76 check every referenced path, run `node bin/validate-mcp-tools.mjs --ci` when applicable and use `npm run check:doctrine` for the Python baseline gate. Missing runners cannot silently pass.
- Lines 78–82 require independent evidence when email or evaluation fixtures appear. Use `node scripts/validate-email-auth.mjs` and the project's evals:ci command or tools/evals/run.ts with --ci. Retain failure and regression above 0.5 as blockers. Keep provider and DNS credentials off Actions.

### .github/workflows/version-drift-check.yml

- Lines 1–41 run independently Mondays at 09:17 UTC. Use [Chromium releases](https://chromiumdash.appspot.com/releases) with a [bounded request](https://curl.se/docs/manpage.html). Compare stable Mac major to the user agent, threshold five.
- Lines 42–76 use [npm view](https://docs.npmjs.com/cli/v11/commands/npm-view/) for Wrangler and SDK versions. Wrangler threshold is two majors when pinned. Both currently lack a tracked rule pin.
- Lines 77–110 compare the supported [Node LTS](https://nodejs.org/en/about/previous-releases) stream with rules/code-style.md and flag any patch mismatch or stale snippet.
- Lines 112–123 require all four results. Locally provide a separate GITHUB_OUTPUT file per probe. Convert the four key-value reports to a JSON array in PROBES_JSON and apply the final jq filter. Preserve the result with the revision.

### tests/manual-workflows.test.mjs

- Lines 1–100 parse all workflows with PyYAML, verify read-only permissions and pins, reject duplicate events and test [jq predicates](https://jqlang.org/manual/) with synthetic reports. Run `node --test tests/manual-workflows.test.mjs` offline. The checks do not prove remote runner availability or scheduler installation.
