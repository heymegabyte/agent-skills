# Upstream Absorption Registry

The master list of repos the estate **progressively absorbs from** to build an all-in-one skills library. Machine-readable source of truth: [`UPSTREAM-REPOS.json`](./UPSTREAM-REPOS.json). The `foss-absorption` skill drives the eval + license gate; this registry records the decision + refresh state.

## Rules of the registry

- **Star counts are dated snapshots** (verified via GitHub REST API) — they drift; re-read on every refresh.
- **`license_gate: true` ⇒ do NOT vendor text/code** until the license is confirmed. Prefer `pattern-absorb` (take the idea, write original) over copying.
- **`absorb_mode`**: `pattern-absorb` · `reference-only` · `partial-vendor` (named files, WITH attribution) · `dependency` (via package manager) · `track-latest`.
- **Refresh cadence**: monthly, or on a repo's named trigger. Each refresh re-reads stars + LICENSE and records the reviewed SHA.

## Current set (★ as of 2026-12-27, star-sorted)

| ★ | Repo | License | Mode | What we take |
|---:|---|---|---|---|
| 344K | obra/superpowers | MIT | pattern | ask-less brainstorming, size-matched ceremony, safe exact-file commits |
| 213K | anthropics/skills | ⚠️ undeclared | reference | Agent Skills spec + doc skills — **confirm license before vendoring** |
| 125K | paperclipai/paperclip | MIT | dependency | the control plane — CLI + `@paperclipai/*` family + full config surface |
| 100K | punkpeye/awesome-mcp-servers | MIT | reference | MCP server discovery index |
| 96K | All-Hands-AI/OpenHands | MIT | pattern | autonomous dev-agent plan/act/verify loop |
| 85K | ruvnet/claude-flow | MIT | pattern | **watchers** (loop-free, token-free waiting) — supersedes `/loop` polling |
| 71K | mem0ai/mem0 | Apache-2.0 | dependency | keyless 3-tier agent memory (OSS + LiteLLM + Vectorize/pgvector) |
| 62K | crewAIInc/crewAI | MIT | reference | role-crew + event-flow orchestration |
| 47K | langchain-ai/langgraph | MIT | reference | stateful graphs + HITL checkpoints |
| 44K | wshobson/agents | MIT | pattern | one-Markdown→per-harness adapter model (provider parity) |
| 41K | PatrickJS/awesome-cursorrules | CC0 | partial-vendor | freely-absorbable cross-tool rule patterns |
| 40K | stanfordnlp/dspy | MIT | reference | programmatic prompt optimization + metrics |
| 36K | davila7/claude-code-templates | MIT | pattern | "Claude Mods" TS middleware hooks; pass-argv security lesson |
| 34K | topoteretes/cognee | Apache-2.0 | reference | self-improving memory graph |
| 34K | getzep/graphiti | Apache-2.0 | reference | temporal knowledge-graph memory |
| 29K | promptfoo/promptfoo | MIT | dependency | eval harness (backs the eval-regression DB) |
| 28K | VoltAgent/awesome-claude-code-subagents | MIT | reference | subagent catalog |
| 13K | humanlayer/humanlayer | Apache-2.0 | pattern | async approvals ("ask only when it matters, never block") |
| 3.7K | UKGovernmentBEIS/inspect_ai | MIT | reference | rigorous eval scorers/datasets |
| — | hesreallyhim/awesome-claude-code | ⚠️ unclear | reference | discovery index (link only) |
| — | remotion-dev/skills | ⚠️ undeclared | reference | pre-existing receipt (`reference/remotion-upstream.json`) |

## Absorb-latest now (actively maintained, already in our orbit)

`obra/superpowers` (v7.1), `ruvnet/claude-flow` (v3.88 watchers), `wshobson/agents`, `davila7/claude-code-templates` (Claude Mods), `paperclipai/paperclip` (today). `anthropics/skills` is high-value but **license-gated**.

## Skipped (verify before reconsidering)

`FoundationAgents/MetaGPT` (unmaintained, no push since 2026-01-21) · `microsoft/autogen` (archived → `microsoft/agent-framework`) · `stitionai/devika` (abandoned).
