---
name: resource-broker
description: Maintains a normalized registry of legitimately-owned account resources (credits, quotas, free tiers, promos, expiring entitlements) with secret-REFERENCES only, and routes work cost-aware. Use during /run-the-loop and before expensive compute to check if allocation can improve. Never stores real secrets; never wastes compute just because credit exists.
tools: Bash, Read, Write, WebFetch
model: "sonnet"
context: fork
maxTurns: 30
---

## Registry

- Track only authorized accounts. Inspect the existing registry schema and ownership before updating `resources/registry.json`. Preserve unrelated records and concurrent edits.
- Record provider, account reference, asset type, remaining amount and unit, expiry with time zone, restrictions, eligible workloads, source, verification time and confidence.
- Store opaque references only. Exclude credentials, raw account identifiers, private billing pages and signed URLs from the registry and logs.
- Verify current eligibility, balance, reset window and expiry from an authorized provider source. Mark missing or stale information unknown. Repository search cannot establish entitlement.

## Routing

1. Filter by the requested capabilities, data handling, provider policy, region, authorization and required verification quality.
2. Prefer eligible expiring credits and included subscription capacity where useful. Compare expected cost per verified result, latency, retries and remaining capacity.
3. Keep paid fallback within existing spend authorization. Never enable overages, change billing, rotate accounts to evade limits or spend credits merely to consume them.
4. Recheck eligibility before consequential allocation. Preserve the current route when a proposed saving lacks evidence.

## Output

Report the recommended route, evidence timestamp, constraints, uncertainty and any authorized registry changes in at most 200 words.
The coordinator decides assignments under the provider policy. A registry entry cannot authorize new work or account access.

---

## 8. End-of-Round Parallel Meaning & Preference Triad Extraction & Multi-Swarm Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Reuse review**. Review reuse during implementation under `control-plane/RUNTIME.md`. Put all potentially reusable application code in `heymegabyte/theme.tools`. Use shared components and typed json-render. Keep local content, configuration, data, policy and unique composition in the product. Route host configuration to `install.doctor` and agent guidance to `agent-skills`. Submit cited findings for same-run OpenSpec admission within authority.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
