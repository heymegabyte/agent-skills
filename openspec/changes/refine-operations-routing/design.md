## Decision

Keep path fields absent. [Claude Code rules](https://code.claude.com/docs/en/memory) use absence for unconditional loading, while the local router supplies an empty list when indexing. Its default priority is three. Match specific phrases in the existing SQL index and preserve authored triggers. Confidence is 0.95 for the metadata contract. Lexical ranking and pack expansion remain separate selection mechanisms.

Codex retained the routing decision and its verification together because these rules govern provider selection, host permissions and scope. The references below explain topic boundaries. They do not validate internal deployments, historical counts, model availability or permissions.

### rules/CHANGELOG.md

- Lines 1–11 and 12–28 cover the history header and monitoring, delivery, workstation and browsing records. Keep dated events out of phrase selection per [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
- Lines 29–37, 38–48, 49–56 and 57–81 record imports, provisioning, development and compression history. Preserve their order and empty trigger list per the [changelog convention](https://keepachangelog.com/en/1.1.0/).

### rules/agent-provider-policy.md

- Lines 1–22, 23–36 and 37–46 separate internal delegation from architectural judgment. [OpenCode providers](https://opencode.ai/docs/providers/) describe configurable providers, while role assignments belong to this repository.
- Lines 47–64, 65–71 and 72–81 separate model dispatch, worker placement and research. Use internal routing phrases because [LiteLLM routing](https://docs.litellm.ai/docs/routing) covers only part of the policy.
- Lines 82–107 describe [Paperclip](https://github.com/paperclipai/paperclip) governance and [OpenClaw](https://docs.openclaw.ai/concepts/architecture) runtime roles. Avoid matching each product alone.
- Lines 108–119, 120–128, 129–142 and 143–154 describe internal CLI boundaries. [Codex authentication](https://developers.openai.com/codex/auth/) and [OpenCode providers](https://opencode.ai/docs/providers/) expose distinct configuration choices.
- Lines 155–166 and 167–173 separate product billing and fallback. Keep generic product prompts out of [provider selection](https://docs.litellm.ai/docs/routing).

### rules/cloudflare-native-provisioning.md

- Lines 1–24, 25–28 and 29–38 cover local naming and [AI Gateway BYOK](https://developers.cloudflare.com/ai-gateway/configuration/bring-your-own-keys/). Keep the existing infra pack.
- Lines 39–46, 47–53 and 54–59 already match [widget management](https://developers.cloudflare.com/turnstile/get-started/widget-management/api/), [workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) and [custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).
- Lines 60–65, 66–69 and 70–73 cover adjacent [PostHog](https://posthog.com/docs/api/overview), [SES](https://docs.aws.amazon.com/ses/latest/dg/creating-identities.html) and [asset bindings](https://developers.cloudflare.com/workers/static-assets/binding/). Preserve the narrower authored triggers.

### rules/fleet-secret-handling.md

- Lines 1–12 and 13–20 concern host-specific handling, separation, logs and incident response. Use fleet phrases to avoid broad matching on product secrets. See [GitHub secure use](https://docs.github.com/en/actions/reference/security/secure-use) and [Infisical identities](https://infisical.com/docs/documentation/platform/identities/machine-identities).

### rules/infisical-profile-topology.md

- Lines 1–15, 16–25, 26–32, 33–38 and 39–43 distinguish ownership, profiles and host provisioning. Match [Infisical machine identities](https://infisical.com/docs/documentation/platform/identities/machine-identities) explicitly.
- Lines 44–86 and 87–92 concern workload boundaries and provider setup. [Google workload federation](https://cloud.google.com/iam/docs/workload-identity-federation) is relevant to only one part of this rule.
- Lines 93–99 and 100–105 include deployment-specific media notes. Avoid model triggers because the [Workers AI catalog](https://developers.cloudflare.com/workers-ai/models/) can change.

### rules/machine-recovery-repo.md

- Lines 1–16, 17–38, 39–57 and 58–73 separate [shared setup](https://www.chezmoi.io/user-guide/setup/) from host records. Keep recovery prompts distinct from general workstation configuration.
- Lines 74–81, 82–90 and 91–97 cover restore tests and local examples. [AWS recovery testing](https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_backing_up_data_periodic_recovery_testing_data.html) supports preserving the recovery runbook trigger.

### rules/paperclip-openclaw-agentskills-synergy.md

- Lines 1–14 cover integration, handoffs, leases and work records. Match the joint [Paperclip](https://github.com/paperclipai/paperclip) and [OpenClaw](https://docs.openclaw.ai/concepts/architecture) context.
- Lines 15–20 and 21–25 cover agent indexing, scheduling, telemetry and approvals. Generic [FTS5](https://www.sqlite.org/fts5.html) and [trace context](https://www.w3.org/TR/trace-context/) questions should stay independent of the local deployment.

### rules/split-work-into-ledger.md

- Lines 1–14 and 15–22 cover decomposition and durable progress. Use explicit backlog phrases, consistent with [GitHub sub-issues](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/adding-sub-issues).
- Lines 23–27 and 28–33 describe local intake and anti-patterns. [GitHub Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects) provides a comparison for tracking work, without determining the local cycle size.

### rules/verify-against-source-of-truth.md

- Lines 1–12, 13–19 and 20–29 distinguish displayed state from underlying records. Match explicit reconciliation phrases. See [D1 result methods](https://developers.cloudflare.com/d1/worker-api/prepared-statements/).
- Lines 30–33, 34–39 and 40–45 cover causal verification and false empty states. [Playwright API testing](https://playwright.dev/docs/api-testing) describes checking server state after browser actions. Keep generic page verification separate.

### rules/workstation-shared-provisioning-policy.md

- Lines 1–43, 44–63 and 64–72 already match provisioning, caches and [chezmoi templates](https://www.chezmoi.io/user-guide/templating/).
- Lines 73–78, 79–83 and 84–91 concern [port publishing](https://docs.docker.com/engine/network/port-publishing/), desktop sharing and [GPU support](https://docs.ollama.com/gpu). Preserve host scope.
- Lines 92–97 and 98–111 concern [restore procedures](https://restic.readthedocs.io/en/stable/050_restore.html) and host-specific tools. No general backup trigger is needed.
- Lines 112–115, 116–121, 122–127, 128–135 and 136–141 cover startup and host checks. Existing triggers include [Node TypeScript](https://nodejs.org/api/typescript.html) and [VM settings](https://docs.kernel.org/admin-guide/sysctl/vm.html).
- Lines 142–156 and 157–169 cover host checks, [network time](https://developers.cloudflare.com/time-services/nts/) and [pressure metrics](https://docs.kernel.org/accounting/psi.html). Keep deployment-specific thresholds out of the matcher.
- Lines 170–175 cover [MCP transports](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports). Retain the specific shared process triggers.

### tests/operations-routing.test.py

- Lines 1–68 compare source headers, manifest membership and the actual matcher on a temporary [SQLite database](https://docs.python.org/3/library/sqlite3.html). No live host operations run.
