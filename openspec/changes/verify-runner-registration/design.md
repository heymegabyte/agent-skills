# Verify runner registration

## Operator procedure

- Run `python3 control-plane/register-runners.py` for an offline plan. Check machine, worker count, custom labels and enabled repositories.
- Use `--apply` only on an authorized Linux host with Python 3.12+, authenticated GitHub CLI and user systemd. Review the selected repositories first. This replaces group access and allows public repositories if any enabled project is public.
- Keep untrusted pull requests away from persistent workers. The installer checks group access. It cannot establish that every workflow is trusted.
- Full host setup still synchronizes repositories and services. Its optional `--register-runners` also registers workers and pushes manual callers. No workflow dispatch is required.
- Inspect hooks with `python3 control-plane/runner_safety.py --ai "$HOME/ai"`. Review findings before using `--repair`. Restart affected idle services after repair. A pattern check cannot certify arbitrary scripts.
- If interrupted, compare the local worker metadata with GitHub before retrying. Incomplete directories require manual review. Group edits and remote registrations cannot be rolled back atomically.

## Verification boundaries

- Confidence is 0.9 for the offline behavior. Tests simulate Linux, release assets, registration, systemd and GitHub. Live authentication, service startup and registration remain untested.
- Installation assumes a trusted host account. A release digest checks the downloaded bytes against GitHub metadata. It cannot independently prove upstream provenance or the integrity of an existing installation.
- Archive size limits are 512 MiB compressed and 2 GiB expanded. Updating an existing worker remains the responsibility of the runner updater.
- The owner retained the security-sensitive integration and test review together. Host configuration outside these scripts is unchanged.

## Section review

### control-plane/register-runners.py

- Lines 1–34. Check positive numeric GitHub identifiers. [docs.github.com](https://docs.github.com/en/rest/actions/self-hosted-runners).
- Lines 35–68. Validate machine, project selection and custom routing labels before contacting GitHub. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/apply-labels).
- Lines 69–92. Reject repeated IDs or changes to totals between pages. [docs.github.com](https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api).
- Lines 93–144. Match existing group membership before reconciling selected repositories and reading them back. [docs.github.com](https://docs.github.com/en/rest/actions/self-hosted-runner-groups).
- Lines 145–162. Resolve exactly one stable release asset for the host. [docs.github.com](https://docs.github.com/en/rest/releases/releases).
- Lines 163–188. Require the expected download URL, byte count and SHA-256 metadata before cache publication. [docs.github.com](https://docs.github.com/en/rest/releases/assets).
- Lines 189–201. Reject redirected or incomplete worker scripts. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 202–212. Hash the open file again before decompression. [docs.python.org](https://docs.python.org/3/library/hashlib.html).
- Lines 213–227. Limit expanded bytes and use the tar data filter in a temporary directory. [docs.python.org](https://docs.python.org/3/library/tarfile.html).
- Lines 228–233. Limit command lookup to known paths. [www.freedesktop.org](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html).
- Lines 234–267. Use the runner input environment and discard child diagnostics. [raw.githubusercontent.com](https://raw.githubusercontent.com/actions/runner/main/src/Runner.Listener/CommandSettings.cs).
- Lines 268–285. Match organization, worker and pool metadata. [raw.githubusercontent.com](https://raw.githubusercontent.com/actions/runner/main/src/Runner.Common/ConfigurationStore.cs).
- Lines 286–303. Validate installation directories and replace units atomically. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 304–349. Retain slice limits and require active worker services. [www.freedesktop.org](https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control.html).
- Lines 350–365. Bound polling for online names, IDs and labels. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/monitor-and-troubleshoot).
- Lines 366–389. Serialize host installation while keeping ordinary plans offline. [docs.python.org](https://docs.python.org/3/library/fcntl.html).
- Lines 390–436. Separate reusable identities from new workers and reconcile them before service activation. [raw.githubusercontent.com](https://raw.githubusercontent.com/actions/runner/main/src/Runner.Listener/Configuration/ConfigurationManager.cs).
- Lines 437–447. Require the complete apply option and suppress exception details. [docs.python.org](https://docs.python.org/3/library/argparse.html).

### control-plane/runner_safety.py

- Lines 1–13. Limit inspection to runner job hooks. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/run-scripts).
- Lines 14–20. Reject linked and oversized files. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 21–33. Treat ambiguous hook paths as unresolved without shell execution. [docs.python.org](https://docs.python.org/3/library/shlex.html).
- Lines 34–47. Use a private temporary file and recheck the original before replacement. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 48–97. Remove only references matching the known export pattern and keep values out of reports. [docs.github.com](https://docs.github.com/en/actions/reference/security/secure-use).
- Lines 98–107. Require explicit repair and surface unresolved issues through exit status. [docs.python.org](https://docs.python.org/3/library/argparse.html).

### control-plane/finish-setup.py

- Lines 1–18. Keep registration and manual caller publication opt-in. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
- Lines 19–28. Require clean main before setup. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 29–50. Request elevated login scopes only for runner setup. [cli.github.com](https://cli.github.com/manual/gh_auth_login).
- Lines 51–74. Filter paginated repository discovery by organization. [cli.github.com](https://cli.github.com/manual/gh_api).
- Lines 75–78. Limit the setup commit to manifest resolution. [git-scm.com](https://git-scm.com/docs/git-commit).
- Lines 79–107. Verify default branch during repository setup and retain the existing private dashboard bootstrap. [cli.github.com](https://cli.github.com/manual/gh_repo_clone).
- Lines 108–133. Preserve host synchronization and run registration only after repository pushes. [git-scm.com](https://git-scm.com/docs/git-push).
- Lines 134–135. Keep imports inert. [docs.python.org](https://docs.python.org/3/library/argparse.html).

### control-plane/tests/test_runner_registration.py

- Lines 1–33. Build a minimal enabled and disabled project fixture. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 34–58. Inject temporary roots and block host operations on import. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 59–75. Cover machine overrides and unsafe labels. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/apply-labels).
- Lines 76–87. Exercise duplicate and incomplete pages. [docs.github.com](https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api).
- Lines 88–102. Inspect the child environment and timeout output without executing a runner. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 103–138. Generate valid and traversing tar fixtures and corrupt cache bytes. [docs.python.org](https://docs.python.org/3/library/tarfile.html).
- Lines 139–145. Reject partial installations. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/add-runners).
- Lines 146–156. Assert setup skips registration and caller publication by default. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
- Lines 157–163. Prevent malformed enablement from silently changing the selected set. [docs.github.com](https://docs.github.com/en/rest/actions/self-hosted-runner-groups).
- Lines 164–231. Model group policy, repository selection and registration responses. [docs.github.com](https://docs.github.com/en/rest/actions/self-hosted-runner-groups).
- Lines 232–253. Exercise reuse, wrong identity, missing architecture and offline responses. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/monitor-and-troubleshoot).
- Lines 254–272. Reject stale access and group mismatch. [docs.github.com](https://docs.github.com/en/rest/actions/self-hosted-runner-groups).
- Lines 273–280. Detect changes between verification and extraction. [docs.python.org](https://docs.python.org/3/library/hashlib.html).
- Lines 281–291. Reject abbreviated mutation flags. [docs.python.org](https://docs.python.org/3/library/argparse.html).

### control-plane/tests/test_runner_safety.py

- Lines 1–39. Distinguish known exports from unrelated hooks. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/run-scripts).
- Lines 40–56. Preserve unresolved references. [docs.python.org](https://docs.python.org/3/library/shlex.html).
- Lines 57–66. Reject redirected environments. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 67–79. Check line endings, retained bytes, mode and redaction. [docs.python.org](https://docs.python.org/3/library/os.html).
