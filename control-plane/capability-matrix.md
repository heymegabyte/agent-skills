# Capability matrix

Use this matrix to qualify a specific run. Record the client and version, account, environment, repository, revision, time, allowed action and observed result. Mark missing evidence unverified. Record denials and failures separately.

## Choose an execution surface

- Local Code and Claude Code Web have separate tools, credentials, workspace state and network access. Check them independently. Never copy a deployment secret into a web session to reproduce local access.
- For Claude Chat or Cowork, check the exposed connector and its granted actions. A browser can inspect a page only within its session permissions. Neither surface inherits a terminal's authority.
- For CI, confirm the applicable workflow, runner and permissions. Follow [fleet policy](FLEET.md) for explicit one-off dispatch. Record the actual execution surface even if another client initiated the request.
- Verify the selected client and account with a scoped read before any authorized change. Finding an executable such as `agy` does not prove a signed-in session. A successful read does not grant write permission.

## Qualify each result

| Capability | Execution surface | Evidence to retain |
| --- | --- | --- |
| Resolve target | Local or web terminal | Match the resolved repository, Worker and domain to the project manifest. Stop on ambiguity. |
| Risk classify | Terminal or CI | Record changed paths, intent, classification and reasons. Check the required authority separately. |
| Implement change | Authorized workspace | Review the diff against the approved scope and starting commit. |
| Run tests | Terminal or CI | Capture the exact command, tested revision, exit status, failures and skips. |
| Build | Terminal or build service | Match the artifact and build log to the source revision and environment. |
| Deploy preview | Authorized publisher | Capture the preview URL, deployed version and a preview-specific check. |
| Deploy prod | Authorized publisher | Match the deployment and traffic allocation to production. Verify the intended hostname and user journey. |
| HTTP verify | Terminal or CI with target access | Compare response type, content, status and release identity to independent expectations. |
| Browser visual verify | Browser or configured browser runner | Capture the actual state and viewport, compare the rendering and exercise the interaction. |
| Rollback | Authorized publisher | Check data and binding compatibility first. Verify restored traffic, release and behavior afterward. |
| Cache invalidate | Approved dashboard or API | Record zone, affected URLs or tags and purge result. Fetch affected content again. |
| Push branch/PR | Git client or approved connector | Compare the remote ref with the intended full commit. Check the PR separately when requested. |
| Cloudflare MCP read | Connected client | Confirm the scoped account and resource returned by a permitted read. |
| Gmail draft | Approved mail connector | With explicit authorization, verify the draft ID and recipients in the intended account. Sending requires separate authority. |
| Skills sync | Installer or account UI | Check the source revision, installed copy and discovery in the intended client. |
| Run-the-loop | Approved manual caller | Confirm the run ID, target, base and result commits, checks and terminal outcome. |
| Resource broker | Approved broker client | Record scope and sanitized outcome. Exclude secret values and raw credential responses. |

## Check release identity

For a service exposing the expected health contract, substitute the intended HTTPS origin and independently recorded release ID in this example.

```sh
node control-plane/ccctl.mjs verify https://app.example.org/ --revision abc1234 --asset /api/health
```

The verifier checks the page and a distinct same-origin health response with HTTP 200, JSON boolean `ok` set to true and the exact expected `revision`. A stale revision fails even when the page loads. Without independent release evidence, production remains unverified. Check the actual traffic split and user outcome separately.

## Preserve external evidence

Use the [external acceptance template](templates/external-acceptance-evidence.md) only with host-designated inputs. Keep exact source and command material in an approved private channel. If either contains secrets, request safe host-approved inputs and leave acceptance unverified. A redacted copy cannot establish an exact match.

## References

- [Cloud sessions](https://code.claude.com/docs/en/claude-code-on-the-web), [skill discovery](https://code.claude.com/docs/en/skills), [manual workflows](https://docs.github.com/en/actions/managing-workflow-runs/manually-running-a-workflow) and [Gmail drafts](https://developers.google.com/workspace/gmail/api/guides/drafts)
- [Worker deployments](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/), [rollback constraints](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/), [cache purge](https://developers.cloudflare.com/cache/how-to/purge-cache/) and [visual comparison](https://playwright.dev/docs/test-snapshots)
