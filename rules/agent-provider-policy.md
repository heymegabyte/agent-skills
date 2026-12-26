---
priority: 3
pack: "core"
triggers: ["agent provider policy", "agent-provider-policy", "OpenCode delegation", "internal agent routing"]
---

# Agent Provider Policy (canonical SSOT)

The standing team is Codex + configured Claude subscription accounts + Gemini for independent frontier judgment, with OpenCode + DeepSeek swarms handling context-light research, mechanical coding, tests, migrations and documentation that do not materially lose quality. Paperclip owns tasks, budgets and approvals; GitHub Sync mirrors Paperclip-owned engineering work using immutable origin IDs. Machine-readable routing and the monthly lane exercise live in `config/agent-fleet-routing.json`; never invoke every provider on every task merely to satisfy utilization.

> Single source of truth for which providers our **internal development / research /
> agent-orchestration** layer may use. These are hard rules. `CLAUDE.md`, `AGENTS.md`, and
> `rules/model-routing.md` REFERENCE this file — never fork divergent copies.
> Scope = internal dev agents only. Customer-facing product LLM features are governed
> separately (see § Product-runtime boundary).
>
> Objective: maximize **useful + correct + tested + integrated implementation throughput per
> iteration** — cheap DeepSeek workers do most parallelizable implementation; Claude + Codex
> concentrate expensive intelligence on architecture, research, judgment, integration.

## Fully leverage Codex / Claude / Gemini when wise — ESPECIALLY visual inspection (standing, Brian 2026-12-16)

OpenCode+DeepSeek is the throughput default (`litellm/deepseek-v4-pro` as the opencode main `model`; Omen vLLM `litellm/hybrid-coder` as the opencode `small_model` for the trivial tier). But **escalate to a subscription frontier CLI (`claude` / `codex` / `gemini`) the MOMENT a task materially benefits** — never withhold a premium provider when it would improve the outcome, and never burn one on trivial work:

- **Visual inspection / multimodal QA is a FIRST-CLASS, highest-priority escalation.** Any screenshot review, rendered-UI critique, visual diff, design-rubric score, or multimodal judgment MUST route to a frontier CLI — **Gemini** first (multimodal/visual-QA lead), then **Codex** / **Claude** — and **NEVER DeepSeek/OpenCode** (text-only; it literally cannot see). Pair CF Browser Run / Playwright screenshots → frontier-vision critique on every UI-touching change.
- Also escalate for: frontier architecture, ambiguous requirements, security-sensitive judgment, novel/hard debugging, cross-cutting synthesis, conflict resolution, independent/adversarial review, final acceptance.
- Run them **in parallel** (native parallel calls / `invoke_subagent` / parallel CLI launches) whenever the work is independent.
- Use subscription CLIs for interactive frontier sessions. Follow the supported launcher commands under Enforcement tooling.
- If a client is unavailable, record the gap and route to an approved alternative. Never enable API billing to recover a subscription session.

## Cross-harness OpenCode delegation mandate

This mandate applies equally when the parent session is **Codex, Claude Code, or Gemini CLI**:

1. Classify each work unit before implementation as `frontier-required` or `throughput-safe`.
2. Delegate every `throughput-safe` unit to OpenCode + DeepSeek whenever it is expected to complete correctly. Premium-model capacity saved is itself sufficient value; a wall-clock speedup is not required.
3. Keep premium/frontier models focused on architecture, ambiguous requirements, security-sensitive judgment, novel debugging, cross-cutting synthesis, conflict resolution, final acceptance, and — ESPECIALLY — **visual inspection / multimodal QA** (screenshots, rendered-UI critique, visual diffs, design-rubric scoring), which DeepSeek/OpenCode cannot perform (text-only). Fully leverage Codex/Claude/Gemini the moment a task materially benefits; prefer Gemini for the visual/multimodal lane.
4. Do not retain routine work in Codex, Claude, or Gemini merely because that model discovered or planned it. Handoff after the judgment-heavy phase.
5. The parent frontier model owns decomposition, contracts, review, integration, and verification; OpenCode owns the bounded implementation volume.

Typical `throughput-safe` work includes mechanical code changes, scoped feature shards with explicit acceptance criteria, tests, fixtures, migrations, documentation, formatting, cataloging, codebase exploration, independent research breadth, cleanup, and first-pass failure triage. Escalate back to the parent when a worker encounters unclear requirements, architectural choice, sensitive authorization/data handling, repeated failure, or evidence that the task is not actually bounded.

When two or more independent throughput-safe slices exist, launch an **OpenCode swarm** unless coordination, contention, or launch overhead would make the total outcome worse. Do not require a minimum time saving: reduced Codex/Claude/Gemini usage, greater coverage, independent attempts, and preserved premium context all count as benefits. Start with 3–4 workers when the queue is small. For a large backlog, fill the capacity available for independent slices within the approved scheduler, host pool, provider quotas, and budget. Run independent Codex and Gemini review or architecture assignments concurrently when they improve quality while OpenCode handles ready implementation slices. Record the concrete constraint when it limits dispatch, and rebalance as workers finish. Assign disjoint file/module ownership, give each worker a compact contract, and prohibit nested swarms unless the scheduler explicitly permits them. Use serial waves for dependencies or shared hot files. Swarm output is untrusted until the parent folds it, checks conflicts, and runs the complete verification suite once.

### Frontier — architecture · research · judgment · OpenSpec Authoring (subscription CLIs ONLY)

- **Claude Code** (`claude` CLI, user's Claude subscription) — **Primary Architect** with a fully-loaded, hydrated context within the active model budget, OpenSpec specification author (`proposal.md`, `design.md`, `tasks.md`, `specs/`), integrator, final implementation judge, hard debugging, requirements reconciliation, deep architectural expansion, final verification.
- **Codex** (`codex` CLI, user's ChatGPT subscription) — independent heavy researcher, architecture challenger, OpenSpec Architect/critic, second opinion, adversarial reviewer, plan/prompt critic, independent solution generator.
- **Gemini CLI / Antigravity** (user subscription) — independent multimodal/frontier Architect, OpenSpec author, judgment, and review; like Codex and Claude, it delegates throughput-safe execution to OpenCode rather than consuming its premium context on routine volume.
- **HARD RULE — OpenSpec Authorship (`[[openspec-operating-contract]]`, `[[total-convergence-and-openspec-handoff]]`)**: **NEVER spell out the details of the app or author OpenSpec architectural specifications (`proposal.md`, `design.md`, `tasks.md`, `specs/`) with `opencode` (DeepSeek).** Prefer `claude` (with a fully-loaded, informative context), `codex`, or `antigravity` as the Architect who writes the OpenSpec details and posts the linked task to Paperclip MCP / API.
- For important work run Claude + Codex **independently**, then Claude synthesizes (not concat).
- **Codex unavailable/unauthed is NOT fatal** → Claude performs an extra architecture /
  expansion / adversarial-review pass itself, then proceeds.

### Throughput — routine implementation (DeepSeek via OpenCode)

- **OpenCode + DeepSeek** — routine implementation, parallel feature shards, test generation,
  refactors, migrations, repetitive transforms, docs, codebase exploration, independent
  candidate solutions, bug-fix attempts, cleanup, test-failure triage, TODO elimination,
  backlog chunks.
- When enough independent work exists, launch a **DeepSeek swarm** rather than one expensive
  frontier session implementing serially.
- Claude stays architect / integrator / final judge; Codex stays independent review.
- **DeepSeek endpoint = the LiteLLM rotation gateway, NOT a single raw key (Brian 2026-10-30).** OpenCode's DeepSeek rail defaults through `https://llm.megabyte.space/v1` (`[[litellm-gateway]]`): `litellm/deepseek-v4-pro` (reasoning) + `litellm/deepseek-flash` (fast/vision), wired in `~/.config/opencode/opencode.jsonc` (proven live: `llm.provider=litellm`). The gateway provides brokered capacity and tracing. Check live readiness before dispatch. An observed cooldown can defer the worker or select a fallback already authorized by the frozen contract. **Heavily leverage it:** whenever a unit is throughput-safe, run it on OpenCode-via-LiteLLM and fan out swarms — this is the primary lever for throughput AND for preserving Claude/Codex quota. Direct `deepseek/*` (`api.deepseek.com`) is the fallback.
- **LiteLLM custom auto_router groups need an EXPLICIT `router_settings.fallbacks` to a NON-thinking model — `default_fallbacks` does NOT reliably cover them.** A multi-turn agent (e.g. a Paperclip CEO) routed via a complexity/auto router to a DeepSeek thinking model dies EVERY wake on `BadRequestError: "reasoning_content ... must be passed back"` + "no fallback model group found" (the proxy can't echo the prior turn's `reasoning_content`) and the request is NOT retried. Fix: add `{<auto-router-group>: [deepseek-chat]}` (a non-thinking target) to `router_settings.fallbacks`. Verified on swarml.ink's `paperclip/auto` — CEO failing every wake → `succeeded` after the fallback (2026-12-26; [[paperclip-ceo-24-7-activation]], [[paperclip-litellm-hardening]]).
- **Quota preservation — heavily DEFAULT to OpenCode/DeepSeek to protect the finite Claude subscription
  windows (Brian 2026-10-26).** The Claude Max 5h/weekly quota is the SCARCE resource; every routine turn
  spent on Claude is quota NOT available for architecture/judgment. Route aggressively to OpenCode+DeepSeek for
  anything that doesn't need frontier judgment, and use claw-orchestrator **session handoff** to downgrade a live
  session to a cheaper engine/model the moment the hard thinking is done (expensive→cheap mid-task; a stuck Claude
  session → Codex). Spend Claude's quota ONLY where it uniquely wins — that is how you maximize the Claude accounts'
  real capability, not by routing everything to them.

### Durable agents and runner placement

- Reuse a durable agent with the right role and LLC scope. Create a new durable agent only for a distinct role, trust boundary, or capability. Save its definition in agent-skills and its execution settings in the owning configuration.
- Route model selection and approved provider fallback through LiteLLM. Allocate concurrency and authorized workspace placement through the scheduler and runners. A model alias or an available runner does not require another agent identity.
- Before consolidating existing registrations, verify one durable agent can acquire each required runner and requested model, under the applicable trust and workspace policy. Recheck assignment, isolation, budget, and recovery behavior. Keep placement-specific registrations until their work is drained and equivalent routing has been demonstrated.
- Treat qualification fixtures as temporary. Verify their assignments, active runs, routine ownership, and project leadership. Hand off remaining work where needed, retire the fixture through the lifecycle API, and read back its terminal state. Preserve history and reconcile a timed-out retirement before retrying.

### Research expansion

- Use Claude for architecture and synthesis, Codex for independent research and Gemini for long-context or visual review.
- Delegate bounded evidence collection to OpenCode with DeepSeek. Verify findings against primary sources and local versions.
- Record scope, provider, outcome and gaps for each pass. Check installed helpers before relying on host-specific orchestration.

## Fleet management plane — Paperclip over OpenClaw (recommended, as of 2026-10)

- **Paperclip** (`github.com/PaperclipAI/paperclip`, MIT, self-host) is the recommended control
  plane for **managing OpenClaw + every other coding agent** as one governed org: task assignment,
  org chart / roles, per-agent + per-project **budgets & cost tracking**, heartbeats, scheduled
  routines, and **review → final-approval gates** across heterogeneous adapters (Claude Code ·
  Codex · OpenCode · Cursor · Gemini CLI · OpenClaw · custom HTTP). "If it can receive a heartbeat, it's hired."
- **Layering — do not collapse:** Paperclip = management/governance plane → **OpenClaw** =
  per-machine gateway/runtime (chat-in, heartbeat daemon, runs coding sessions) → the **tier agents**
  above (Claude + Codex subscription CLIs; OpenCode+DeepSeek throughput). Paperclip manages OpenClaw;
  it does not replace it.
- **HARD-rule compliance in adapter config (non-negotiable):** Paperclip is BYO-AI (API key *or*
  subscription) — we use **subscription only**. Its `claude`/`codex` adapters launch via
  `bin/with-subscription-cli.sh` (+ `bin/claude-pool.sh` / claw-router for pooled Claude); DeepSeek
  stays via OpenCode. A stray `ANTHROPIC_API_KEY`/`OPENAI_API_KEY` in any Paperclip adapter env =
  policy violation (see HARD provider rules below).
- **Governance maps onto existing doctrine:** Paperclip approval gates = the `autonomous-engineering`
  tiers (autonomous | review-recommended | approval-required | blocked); its budgets = `cost-estimator`
  discipline; its task/comment records pair with `/run-the-loop` + `.claude/run-the-loop/CONVERGENCE.md`.
- **Run it CF-native + safe:** self-host only — never expose the raw Gateway/Control UI; gate behind
  **Cloudflare Access** (as with the OpenClaw Gateway). Embedded Postgres locally → external **Neon**
  in prod. Install `npx paperclipai@latest onboard --yes` (Node ≥24.11; Docker ok); creds via
  `get-secret`. Pin + review deps per `rules/ai-agent-security.md` § Supply chain.
- Supersedes the bare "OpenClaw = orchestrator" framing in `bootstrap/ubuntu-agent-fleet-codex.md`
  - `machines/ubuntu-proxmox-primary.md`: OpenClaw stays the runtime; Paperclip is the plane above it.

## HARD provider rules

### OpenAI (internal orchestration)

- NEVER `OPENAI_API_KEY` for Codex. NEVER the Responses / Chat Completions / Agents API merely
  to make a model research / plan / review / architect / write code / expand a prompt when the
  Codex CLI can do it.
- NEVER silently fall back from Codex subscription → PAYG OpenAI API. NEVER create an OpenAI key.
  NEVER scrape ChatGPT or build an unofficial API. NEVER extract/copy/repurpose Codex OAuth creds.
- Codex uses its official CLI subscription auth only. A stray `OPENAI_API_KEY` must not leak into
  Codex child processes.

### Anthropic (internal orchestration)

- NEVER `ANTHROPIC_API_KEY`. NEVER the Anthropic API/SDK merely to make Claude research /
  architect / review / write code / expand prompts when Claude Code can via subscription.
- NEVER silently fall back subscription → Anthropic Console PAYG. NEVER extract/copy Claude
  subscription OAuth creds.
- Child `claude` processes must NOT inherit `ANTHROPIC_API_KEY` (it overrides the subscription
  and bills). Launch via the sanitizing helper below.

### DeepSeek (ALLOWED — preferred inexpensive implementation provider)

- DeepSeek API usage IS allowed, via OpenCode as the normal harness.
- Run `opencode auth login` to configure native credentials. Keep the OpenCode auth file private, owned by the account and mode `0600`.
- Launch jobs through `bin/opencode-deepseek.sh` with an explicit `-m provider/model` or a supported configured model.
- Direct DeepSeek uses a private native API entry when available. Otherwise the wrapper selects `DEEPSEEK_API_KEY` from the environment or `get-secret`.
- LiteLLM uses `LITELLM_API_KEY` from the environment or broker. A failed model probe stops the launch.
- The wrapper clears ambient OpenAI and Anthropic billing overrides. It only exports the selected provider key to the final process.
- Never log or commit keys. Avoid an empty environment reference overriding working native authentication.
- A local credential entry alone cannot establish live authorization or the billing account.

## Enforcement tooling (`bin/`)

- `provider-capability.sh` uses Node to report executable discovery, bounded status checks, model listing and billing overrides.
- `--quiet` checks Claude installation, broker presence for the required DeepSeek entry and absence of the four billing overrides. It skips CLI probes.
- OpenCode availability here means a matching model was listed. It establishes neither native authentication nor successful inference.
- Claude, Codex and Antigravity status signals are local observations. A false signal can also mean a timeout, unsupported command or unrecognized response.
- `agy login --status` checks Antigravity. A Gemini instruction file alone provides no login evidence for either Google client.
- `opencode auth list` shows configured providers. Inspect it locally and keep account details private.
- `opencode models deepseek` lists model identifiers. This check does not run inference.
- Launch Claude and Codex via `with-subscription-cli.sh`. It clears `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `OPENAI_API_KEY` and `CODEX_API_KEY` for the child.
- The launcher also permits `agy --version` and `agy login --status` only. Check the effective account separately before relying on a billing method.
- The launcher does not accept `gemini`. Verify Gemini CLI authentication independently through its approved subscription path.
- `check-required-keys.sh` reports legacy profile key presence, including `DEEPSEEK_API_KEY`, and warns on the four inherited overrides above.
  Use `provider-capability.sh` separately for CLI status. Key presence alone cannot establish authentication or billing.

## Product-runtime boundary (NOT governed by the internal ban)

- Customer-facing features intentionally offering OpenAI/Anthropic-backed functionality are
  PRESERVED and billed to the platform, not internal agents: the WLK-39 Resolution Engine
  (`/api/resolve`), the model-registry customer API (`/v1/*`), the editor chat router, the
  per-site voice / social / media owner AI, and the AI-Gateway + `$ai_*` telemetry plumbing.
- Never confuse (1) a product intentionally offering OpenAI/Anthropic features with (2) our own
  dev agents spending API money when a subscription CLI / OpenCode could do the work. (2) is
  forbidden; (1) is preserved.
- Product secrets (`ANTHROPIC_API_KEY` / `OPENAI_API_KEY` as Worker secrets) stay — they are
  product-runtime, not internal-orchestration.

## LiteLLM premium escalation tier — owner-authorized promo-key lane (Brian directive 2026-12-16)

- The LiteLLM proxy (`llm.megabyte.space`) carries a PREMIUM tier — claude/gpt/gemini deployments + the
  `paperclip/auto` `auto_router/complexity_router` that escalates COMPLEX requests to `paperclip/premium` —
  backed by the owner's **promotional API keys** (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`,
  - `ANTHROPIC_API_KEY_2` once loaded). This is an EXPLICIT owner exception to the subscription-only
  internal-orchestration ban above — the owner wants the finite promo CREDITS spent on in-rail complexity
  escalation. Do NOT "correct" it back to subscription-only or delete the premium deployments.
- Scope of the exception: ONLY the LiteLLM-proxy premium models + the `paperclip/auto` router. It does NOT
  authorize minting new keys, auto-enabling PAYG, or using `ANTHROPIC_API_KEY`/`OPENAI_API_KEY` for
  interactive CLI sessions, which stay subscription-only. The keys live in the LiteLLM container env (Coolify), never the dev shell.
- Credit stewardship: promo credits are FINITE — the `complexity_router` classifier (`gpt-4o-mini`) bills
  per request and COMPLEX escalation bills claude/gpt/gemini. Prefer `paperclip/normal` (v4) for routine
  coding; reserve escalation for genuinely complex work; monitor premium balances (extend the DeepSeek
  balance guard to the promo keys).

## Fallback ladder (internal orchestration)

1. Frontier judgment → `claude` (subscription) [+ `codex` (subscription) when authed] → synthesize.
2. Codex unauthed → Claude does the extra independent pass. Not fatal.
3. Throughput implementation → OpenCode + DeepSeek (swarm when parallelizable).
4. Claude subscription unavailable → surface a clear failure (subscription auth required). Do NOT
   auto-enable API credits or mint keys.
