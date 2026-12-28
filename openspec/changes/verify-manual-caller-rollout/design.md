# Manual caller rollout

## Operational decision

- This supersedes the publication step described in the runner registration change. The fleet guide requires separate authorization for every rollout target. Registration alone no longer publishes workflows.
- The roster is the local source of membership and enablement. Its old schedule had no active consumer in this checkout. Preserve the existing five identities, capacity, runtime choices and project-specific verification hints.
- Use `python3 control-plane/update-callers.py <sha>` for local generation. This writes files. Use disposable copies for previews. Existing Git caller edits are protected and identical local output is reusable.
- For an authorized rollout run the same command with `--push` from clean, synchronized main checkouts. Review the shared SHA first. The API checks commit identity and file existence only. The operator must still review the code and ensure credentials permit workflow updates.
- No automatic pulls or forced pushes. Each repository is independent. On interruption compare the local and remote commit before resuming. A rejected push can leave an unpublished local commit. Resolve it deliberately.
- Disabling a roster entry excludes it from generation. Existing workflows are left intact. Review legacy schedules and workflow enablement separately.

## Verification limits

- Confidence is 0.94 in the tested paths. Local bare Git fixtures exercise publication and replay. GitHub responses are simulated. The production remote, runner and dispatch controls remain untouched by these tests.
- This assumes trusted checkouts and local Git configuration. Preflight cannot provide a transaction across repositories or exclude simultaneous external edits. A hook that changes the committed content prevents publication.

## Section review

### control-plane/update-callers.py

- Lines 1–17. Keep generation inert on import. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 18–33. Offer only manual dispatch inputs. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
- Lines 34–36. Match the shared job’s read-only token. [docs.github.com](https://docs.github.com/en/actions/how-tos/security-for-github-actions/security-guides/automatic-token-authentication).
- Lines 37–48. Pin workflow and shared checkout to the same string and forward explicit inputs. [docs.github.com](https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows).
- Lines 49–66. Select unique enabled organization projects and exclude self-invocation. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/manage-access).
- Lines 67–93. Suppress raw subprocess diagnostics, clear Git directory overrides and bound command execution. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 94–108. Check all effective fetch and push URLs against the approved repository. [git-scm.com](https://git-scm.com/docs/git-remote).
- Lines 109–116. Require one exact remote main reference. [git-scm.com](https://git-scm.com/docs/git-ls-remote).
- Lines 117–120. Confirm the requested commit in the shared repository. [docs.github.com](https://docs.github.com/en/rest/commits/commits).
- Lines 121–129. Verify that the shared workflow file exists at the requested revision. [docs.github.com](https://docs.github.com/en/rest/repos/contents).
- Lines 130–138. Reject redirected targets, hard links and oversized files. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 139–152. Protect caller edits and require clean synchronized main before push. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 153–160. Replace through an adjacent temporary file. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 161–164. Limit the commit to the generated path. [git-scm.com](https://git-scm.com/docs/git-commit).
- Lines 165–170. Check the parent, changed path and committed bytes after hooks. [git-scm.com](https://git-scm.com/docs/git-rev-list).
- Lines 171–178. Push the exact verified commit and read back remote main. [git-scm.com](https://git-scm.com/docs/git-push).
- Lines 179–198. Validate all targets and recheck checkout identity before each write. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 199–213. Require an explicit complete publication switch. [docs.python.org](https://docs.python.org/3/library/argparse.html).

### control-plane/tests/test_manual_callers.py

- Lines 1–41. Exercise the command with an isolated manifest. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 42–63. Check rendered dispatch inputs and compatible reusable workflow parameters. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax).
- Lines 64–71. Reject mutable revision names before generation. [docs.github.com](https://docs.github.com/en/actions/reference/security/secure-use).
- Lines 72–93. Exclude disabled rows and reject ambiguous rosters. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/manage-access).
- Lines 94–100. Prove a redirected second destination leaves the first intact. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 101–107. Verify numeric revisions stay strings and the caller grants only read access. [docs.github.com](https://docs.github.com/en/actions/how-tos/security-for-github-actions/security-guides/automatic-token-authentication).
- Lines 108–118. Check the actual roster contains no cron and generates all enabled callers. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).
- Lines 119–155. Use disposable local main and bare remote repositories. [git-scm.com](https://git-scm.com/docs/git-init).
- Lines 156–165. Verify a second rollout adds no commits and remote main matches. [git-scm.com](https://git-scm.com/docs/git-ls-remote).
- Lines 166–176. Reject mismatched push destinations even with a valid fetch URL. [git-scm.com](https://git-scm.com/docs/git-remote).
- Lines 177–193. Preserve staged work, unpublished history and other branches. [git-scm.com](https://git-scm.com/docs/git-status).
- Lines 194–201. Leave local caller edits intact. [git-scm.com](https://git-scm.com/docs/git-diff).
- Lines 202–211. Exercise a real hook changing the committed caller. [git-scm.com](https://git-scm.com/docs/git-commit).
- Lines 212–217. Require successful shared checks before mutation. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 218–226. Check local replay preserves the file inode and never publishes. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 227–237. Reject mismatched commit and file responses. [cli.github.com](https://cli.github.com/manual/gh_api).

### control-plane/fleet.json

- Lines 1–16. Preserve host routing labels and worker capacity without a scheduling field. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/apply-labels).
- Lines 17–29. Keep website generation checks separate from editor and administration checks without assuming frameworks. [developers.cloudflare.com](https://developers.cloudflare.com/workers/testing/).
- Lines 30–42. Preserve cloud control submodule checks. [git-scm.com](https://git-scm.com/docs/git-submodule).
- Lines 43–52. Leave workflow run state authoritative in GitHub. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-workflow-runs).
- Lines 53–65. Keep native desktop verification separate from browser checks. [www.electronjs.org](https://www.electronjs.org/docs/latest/tutorial/testing-on-headless-ci).
- Lines 66–78. Retain database and integration evidence requirements for the service site. [developers.cloudflare.com](https://developers.cloudflare.com/d1/best-practices/local-development/).
- Lines 79–80. Preserve the explicit unresolved project list. [docs.github.com](https://docs.github.com/en/rest/repos/repos).

### control-plane/finish-setup.py

- Lines 1–17. Register runners only when requested and never invoke caller publication. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/manage-access).
- Lines 18–27. Make the option’s effect visible before setup. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 28–49. Remove the workflow grant from registration login. [docs.github.com](https://docs.github.com/en/actions/reference/security/secure-use).
- Lines 50–73. Preserve organization-scoped project resolution. [docs.github.com](https://docs.github.com/en/rest/repos/repos).
- Lines 74–77. Keep roster updates scoped. [git-scm.com](https://git-scm.com/docs/git-commit).
- Lines 78–107. Retain repository bootstrap and branch checks. [git-scm.com](https://git-scm.com/docs/git-remote).
- Lines 108–119. Preserve the existing setup pushes without collecting a workflow revision. [git-scm.com](https://git-scm.com/docs/git-push).
- Lines 120–131. Separate host registration from caller rollout. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
- Lines 132–133. Invoke setup only as a script. [docs.python.org](https://docs.python.org/3/library/argparse.html).

### control-plane/tests/test_runner_registration.py

- Lines 1–145. Preserve the existing offline runner fixtures, credential and archive tests. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 146–155. Assert that an opted-in setup calls registration exactly once and does not invoke the publisher. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
- Lines 156–290. Preserve mocked GitHub state, replay checks and exact flag tests. [docs.python.org](https://docs.python.org/3/library/unittest.mock.html).
