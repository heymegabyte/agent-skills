# Fleet skill discovery and handoffs

Descriptions identify the intended work before an agent opens the body. The existing catalog routing tests verify local triggers. The new tests guard the user-facing descriptions and operational distinctions.

## Section research

### mcp-estate-control-plane/SKILL.md

- Lines 1–17. Make infrastructure inventory distinct from worker diagnosis. Local registry ownership remains explicit. [spec](https://agentskills.io/specification), [trigger](https://agentskills.io/skill-creation/optimizing-descriptions), [mcp](https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/).
- Lines 18–26. Separate discovery, interactive edits and restricted project grants. [auth](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 27–34. Keep human, workload and host routing separate. Portal capabilities and application permissions have distinct owners. [mcp](https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/), [lite](https://docs.litellm.ai/docs/mcp_control).
- Lines 35–39. Check compatibility before promotion. Profile selection and Brandfetch canary grants remain local decisions. [mcp](https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/), [brand](https://docs.brandfetch.com/), [head](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle).
- Lines 40–47. Treat service identity, device posture and upstream controls separately. [authn](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/), [auth](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization).
- Lines 48–56. Check negotiated metadata and tool-level failure flags independently of HTTP success. Verify each consumer. [head](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle), [init](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle), [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 57–61. Bound synchronous work to the documented portal timeout and retain a rollback plan. [limits](https://developers.cloudflare.com/cloudflare-one/account-limits/), [mcp](https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/mcp-portals/).
- Lines 62–69. Keep local change ownership, review and publication rules. [ops](https://openspec.dev/), [deeps](https://opencode.ai/docs/providers/), [gitops](https://git-scm.com/docs/git-push).
- Lines 70–72. Reuse the shared integration only within its approved application boundary. [reuse](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).

### openclaw-integration/SKILL.md

- Lines 1–16. Distinguish orchestration from product requests. Keep commands tied to the checkout because the package excludes the controller. [trigger](https://agentskills.io/skill-creation/optimizing-descriptions), [oc](https://docs.openclaw.ai/tools/skills), [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack).
- Lines 17–22. Verified control-plane/fleet-control.ts branches for fixed-company status and local telemetry. Follow control-plane/FLEET.md for manual dispatch and pause checks. [diag](https://docs.openclaw.ai/gateway/troubleshooting), [status](https://docs.openclaw.ai/cli/status), [action](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).
- Lines 23–29. Separate ancestry, reported outcomes, context provenance and verified delivery. [git](https://git-scm.com/docs/git-merge-base), [links](https://docs.openclaw.ai/concepts/context), [channels](https://docs.openclaw.ai/channels/channel-routing).
- Lines 30–37. Apply the installed issue policy to reviews and retain denials until authorized recovery. [issues](https://docs.paperclip.ing/reference/api/issues/), [review](https://docs.paperclip.ing/guides/power/execution-policy/).
- Lines 38–44. Keep one owner, separate provider scope and record authorized reusable work. [ops](https://openspec.dev/), [deeps](https://opencode.ai/docs/providers/).
- Lines 45–51. Keep preview, registration and delivery evidence separate. Distinguish protocol generations. [tele](https://developers.google.com/analytics/devguides/collection/protocol/ga4/validating-events), [head](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle), [init](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle).
- Lines 52–61. Verified the controller command dispatch against source. Separate write-capable commands and generated source from diagnostic checks. [type](https://nodejs.org/api/typescript.html), [status](https://docs.openclaw.ai/cli/status), [tele](https://developers.google.com/analytics/devguides/collection/protocol/ga4/validating-events).
- Lines 62–67. Preserve final verification and local shared library ownership through release. [gitops](https://git-scm.com/docs/git-push), [reuse](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).

### paperclip-operations/SKILL.md

- Lines 1–16. Name the boundary between coordination and verdict submission. [trigger](https://agentskills.io/skill-creation/optimizing-descriptions), [review](https://docs.paperclip.ing/guides/power/execution-policy/).
- Lines 17–25. Verify company, recipients and eligible roster independently from routing. [agents](https://docs.paperclip.ing/reference/api/agents/), [channels](https://docs.openclaw.ai/channels/channel-routing).
- Lines 26–34. Distinguish paused agents, holds and verification stops. Version-specific fields retain the installed-release qualification and handoff tests. [agents](https://docs.paperclip.ing/reference/api/agents/), [heartbeat](https://docs.paperclip.ing/guides/projects-workflow/routines/).
- Lines 35–42. Respect checkout conflicts and reconcile actual ownership before proceeding. [issues](https://docs.paperclip.ing/reference/api/issues/), [heartbeat](https://docs.paperclip.ing/guides/projects-workflow/routines/).
- Lines 43–48. Preserve stage independence, decision readback and monitor verification. [review](https://docs.paperclip.ing/guides/power/execution-policy/), [issues](https://docs.paperclip.ing/reference/api/issues/).
- Lines 49–54. Bound campaign work to one active owner and reconcile uncertain timeouts. [lease](https://kubernetes.io/docs/concepts/architecture/leases/), [audit](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2).
- Lines 55–62. Follow wake lineage through coalescing and distinguish execution from delivery. [heartbeat](https://docs.paperclip.ing/guides/projects-workflow/routines/), [issues](https://docs.paperclip.ing/reference/api/issues/).
- Lines 63–68. Keep human decisions separate from routine status and require readback. [decisions](https://docs.paperclip.ing/reference/api/decisions/), [review](https://docs.paperclip.ing/guides/power/execution-policy/).
- Lines 69–76. Protect publication authority, verify the running result and keep Actions manual. [gitops](https://git-scm.com/docs/git-push), [action](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow), [purge](https://developers.cloudflare.com/cache/how-to/purge-cache/).
- Lines 77–84. Compare linked changes across companies, checkpoints and paginated source results. [sync](https://docs.github.com/en/rest/issues/issues), [paginate](https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api), [heartbeat](https://docs.paperclip.ing/guides/projects-workflow/routines/).
- Lines 85–92. Preserve the local change owner and independent release checks. [ops](https://openspec.dev/), [deeps](https://opencode.ai/docs/providers/), [gitops](https://git-scm.com/docs/git-push).
- Lines 93–95. Keep company authority with the coordination service. [reuse](https://docs.npmjs.com/cli/v11/configuring-npm/package-json), [agents](https://docs.paperclip.ing/reference/api/agents/).

### paperclip-stage-verdict/SKILL.md

- Lines 1–13. Restrict submission to the assigned participant without blocking ordinary verification. [spec](https://agentskills.io/specification), [review](https://docs.paperclip.ing/guides/power/execution-policy/).
- Lines 14–18. Match the installed policy and verify the actual transition after the decision. [review](https://docs.paperclip.ing/guides/power/execution-policy/), [issues](https://docs.paperclip.ing/reference/api/issues/).
- Lines 19–21. After ambiguous outcomes consult persisted state before another write. Preserve unresolved gates. [audit](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2), [review](https://docs.paperclip.ing/guides/power/execution-policy/).
- Lines 22–24. Shared workflow code grants no additional issue authority. [reuse](https://docs.npmjs.com/cli/v11/configuring-npm/package-json), [review](https://docs.paperclip.ing/guides/power/execution-policy/).

### tests/fleet-discovery.test.mjs

- Lines 1–22. Read the actual shipped skill headers. Verify intent cues, scope and the portable size limit. [test](https://nodejs.org/api/test.html), [json](https://nodejs.org/api/fs.html), [spec](https://agentskills.io/specification).
- Lines 23–32. Guard manual dispatch, company scope and diagnostic evidence. [action](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow), [status](https://docs.openclaw.ai/cli/status), [tele](https://developers.google.com/analytics/devguides/collection/protocol/ga4/validating-events).
- Lines 33–39. Exercise protocol and tool-result guidance. [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [head](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle).
- Lines 40–49. Guard conflict handling, role handoff and ambiguous retry behavior. [issues](https://docs.paperclip.ing/reference/api/issues/), [review](https://docs.paperclip.ing/guides/power/execution-policy/), [audit](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2).

## External boundary

The sources explain public interfaces. The repository determines fleet-specific ownership, provider selection, grants and version pins. These offline checks exercise documentation and local routing. No live roster, portal, review, publication or deployment was queried or changed.
