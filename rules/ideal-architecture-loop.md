---
name: ideal-architecture-loop
description: Context-aware whole-system improvement loop for perfect/build/audit requests spanning product, application, website, infrastructure, security, integrations, operations, and business outcomes.
priority: 3
pack: "core"
triggers:
  - "review the architecture end to end"
  - "whole system architecture review"
---

# Ideal Architecture Loop

For broad “perfect/build/improve the whole thing” work, repeatedly inspect the important lenses below. Skip a lens only with a recorded reason; do not invent irrelevant infrastructure.

`intent → user journeys → product/business → UX/content/accessibility → application/domain → data/state → APIs/protocols → services/jobs → integrations/MCP → agents/models/prompts → identity/secrets/permissions → filesystem/runtime/network/firewall → supply chain/CI/deploy → resilience/recovery → observability/evals/cost → compliance/privacy → operations/support/growth`

For each applicable lens:

1. Establish current evidence from code, runtime, MCP context and authoritative web sources.
2. Generate multiple improvements, deduplicate them, score impact/confidence/effort/risk/reversibility.
3. Check ownership, dependencies, approvals and recovery before admitting work. Preserve the evidence for rejected or blocked options.
4. Record material changes under [OpenSpec](openspec-operating-contract.md). Assign one owner through final verification.
5. Follow [provider policy](agent-provider-policy.md) for independent research and implementation. Review integrated behavior across ownership boundaries.
6. Implement authorized findings and verify the real outcome. Include negative controls and inspect changed evidence before repeating.

Converge after two consecutive passes find no new justified in-scope change above the configured value threshold. Explicit user stops and authorization limits remain controlling. Missing evidence leaves the corresponding outcome open. Preserve an evidence ledger so the next run resumes rather than repeats.
