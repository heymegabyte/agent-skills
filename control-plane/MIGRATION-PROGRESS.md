# Control-plane migration checkpoint

This record covers the 2026-09-30 njsk.org migration. It grants no authority to deploy, change integrations or resume a schedule. The identifiers below are historical abbreviations. Resolve them in the original project before reuse.

## What the session observed

- The session reported publishing `heymegabyte/claude-bootstrap` with setup, commands, agents and documentation. It exercised target resolution, risk classification, planning, invalidation planning and HTTP verification.
- The njsk.org project at `bcac250` included a site manifest, vendored CLI, six commands, settings and shipping instructions. The recorded Workers endpoint returned HTTP 200 with security headers.
- The session reported Cloudflare API read access, local deployment credentials, connected repositories, three Claude routines and a 15-minute job `ddd6685c`. These observations establish no current login, permission or scheduler state.
- Account skill upload, Google Workspace consent and Cloudflare connector setup were listed for follow-up. Their completion was not recorded.

## Build sequence

1. The build for `ef02fed` stopped during initialization because the selected build token had been deleted or rolled. Project code had not run.
2. Creating a token through the dashboard failed. The operator reconnected Workers Builds using an existing token and triggered `83b92b9`. The report mentioned permission warnings. It did not record a final result for that retry.
3. The later report for the custom-domain route fix at `38c6ed8` recorded five successful stages and Worker version `ec868834` serving 100% of traffic at `njsk-org.manhattan.workers.dev`. This was a separate result. It does not establish the current custom domain or release.

## Resume from current evidence

1. Inspect the current repository, Worker, account, domain, production branch, build root and trigger. Check for an existing deployment before retrying. Use one authorized publisher to avoid duplicate releases.
2. For a token error, check the failed stage and the selected build credential with the owner. Verify resource scope and required permissions for the current bindings. Replace an invalid token through the approved service settings. Avoid broadening permissions or reconnecting Git as a routine retry.
3. Keep deployment credentials in the approved build service or protected operator environment. Never paste tokens into a session, setup script, shared clipboard, report or repository. A connected repository alone does not authorize production changes.
4. Match the source commit to the build, deployed version, traffic split and intended hostname. Follow the [capability matrix](capability-matrix.md) for release verification. Record unknowns if the service lacks a revision endpoint.
5. Check current client discovery and connector scopes separately. Follow [fleet policy](FLEET.md) for execution. Do not restart the former job. Recurring checks are for monitoring only.

## References

[Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), [build troubleshooting](https://developers.cloudflare.com/workers/ci-cd/builds/troubleshoot/), [token permissions](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/) and [deployments](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/) describe the controls to inspect. The historical results above come from the prior project record.
