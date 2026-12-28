## Decisions

- Use explicit [subagent tool lists](https://code.claude.com/docs/en/sub-agents) and omit persistent memory for both review roles. Have the owner supply redacted reports from approved checks.
- Use the applicable [verification requirements](https://owasp.org/www-project-application-security-verification-standard/) and record unverified controls separately.
- Treat [rollback compatibility](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/) as independent of code availability. Require measured [canary outcomes](https://sre.google/workbook/canarying-releases/).
- Separate service recovery from [incident learning](https://sre.google/sre-book/postmortem-culture/). Retain the original model and routing fields.

## Verification

Parse the six role headers. Confirm shell and write access are absent from the two reviews. Check role limits, source references, routed skills, policy preservation and strict OpenSpec validation. No production action is needed.
