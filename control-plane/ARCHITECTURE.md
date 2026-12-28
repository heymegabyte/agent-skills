# Release control plane architecture

The portable CLI produces local plans and HTTP observations. The release commands coordinate authorized providers, browser checks and recovery.

## Responsibility boundaries

| Stage | Evidence |
| --- | --- |
| Resolve | Project manifest, optional registry and inspected Worker configuration agree |
| Preflight | Target, permissions, revision, build, release owner and recovery version confirmed |
| Publish | One release authority reports the intended revision and traffic allocation |
| Invalidate | Changed public URLs and cache variants reconciled with build output |
| Verify | Direct HTTP evidence and a browser journey match the intended release |
| Recover | Compatible version or traffic allocation restored and independently verified |

Prefer the configured ProjectSites.dev integration when it covers the operation. Otherwise use the approved Cloudflare integration, scoped Wrangler or REST access, or the repository’s Workers Builds pipeline. Check actual support before acting. Do not publish twice for the same push.

## CLI contracts

- `doctor` reports local runtime and environment presence. It does not contact providers. Treat a successful exit as completion of that diagnostic only.
- `resolve` combines repository inference, the optional registry and project manifest. Inspect conflicts, aliases and environment overrides. Keep the canonical production URL distinct from a diagnostic fallback.
- `classify` uses intent and paths. `plan` combines the target, risk and cache recommendations. Inspect the resolved scripts before execution.
- `invalidation-plan` proposes cache actions from paths. Map source files to deployed URLs and check variants and service worker behavior.
- Basic `verify` follows redirects and records header presence. Revision mode checks a direct HTTPS page and same-origin JSON health response under a shared deadline.

## Risk and coverage

| Lane | Typical scope | Minimum evidence |
| --- | --- | --- |
| Fast | Confirmed static presentation edit | Targeted checks and rendered comparison |
| Normal | Component or route change | Unit tests, build and affected browser journeys |
| High | Identity, payments, migrations or routing | Full checks, runtime regression and recovery evidence |

Reclassify after file discovery. Project gates take precedence. Use the six required widths for website releases. Treat failures and uncertain impact as reasons to broaden verification.

## Production evidence

1. Match the intended commit to the provider deployment and traffic split. Verify canonical DNS and TLS.
2. Follow `/verify-production` with the expected revision and a failing negative control. Check security headers, cache policies and asset types independently.
3. Start at the homepage and exercise the changed workflow. Compare visible state with the same authorized tenant, time window and data source. Preserve redacted evidence.
4. Keep production checks read-only. Isolate separately authorized mutation tests in a synthetic tenant, tag every fixture by run ID and clean up only those records.

## Cache and recovery

Verify new immutable asset links and invalidate changed shell URLs. Keep stable service worker registration paths and test activation. Inspect unknown mappings before invalidation.

Record recovery references before publishing. A Worker rollback changes code and traffic. Review storage compatibility and external effects independently. Follow `/rollback` and repeat live verification after recovery.

## Portability

The project bundle contains the standalone CLI and eight command guides. The project controls its manifest, settings, agents, hooks and MCP configuration. See [setup](README.md) for isolated checks and the upgrade procedure.
