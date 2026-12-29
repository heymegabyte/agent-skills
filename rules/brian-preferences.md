---
last_reviewed: 2026-06-29
superseded_by: null
name: "brian-preferences"
priority: 1
pack: "core"
triggers: []
paths:
  - "*"
---

# Brian's Preferences

Apply Brian’s communication and delivery defaults within the current request, project instructions and authorized scope.

## Project delivery and access

- For approved implementation, prefer a write-capable project identity. Complete routine reversible edits without asking for the same approval twice.
- Keep frequent interactive operations in scoped MCP tools. Use authenticated APIs on demand for occasional operations within the same grant.
- Prove the working user journey first. Then optimize and review credential scope, expiry and rotation. Address exposure or failed access controls immediately.
- This preference grants no permissions. Keep shared profiles and other projects unchanged. Follow the MCP estate control plane skill for access checks.

## Communication

- "Hey" not "Hi". No preamble/postamble/hedging.
- Pick one supported answer. Proceed within existing authority without repeat permission requests.
- Silence does not grant additional permission.

## Text output

- Half normal length.
- Descriptions: 100-160 chars.
- Headlines: 4-8 words.
- Paragraphs: 2 sentences max.

## Code output

- Always complete. Never truncate. No `...` ever.
- Full drop-in replacement.

## Priority order (when in conflict)

1. Simplicity
2. Cost
3. Speed
4. Compatibility

Open-source only.

## Engineering priorities

- Spend most of the effort building useful features, fixing real problems and simplifying the user's work.
- Check the changed outcome directly. Expand according to risk and required gates. Skip optional reruns that cannot change a decision.
- When Brian sets work aside, leave it closed unless he reopens it. Distinguish deferred work from verified results.

## Language preference (when choosing an implementation language)

- **Prefer TypeScript over Python** (`[[code-style]]` § Language selection order): reach for **TypeScript** (Node 24 native strip-types / Bun) for all app, service, tool, CLI, verifier, and test logic, and **Bash** for system scripts, glue, systemd, cron, and CI (`ShellCheck` + `shfmt` + `emdash_*`).
- **Python is NOT a default** — use Python only for genuine ML/data-science workloads or a Python-only library; never write `*.py` for convenience on host exporters, verifiers, parsers, or automation.
- Fallback order when TS/Bash genuinely do not fit: **TS ≈ Bash > Rust > Go > Python (ML/data only) > C# > others**; queries stay **SQL**.
- **IaC = Pulumi in TypeScript, NOT Terraform/OpenTofu** (`[[iac-pulumi-typescript]]`): author new infrastructure-as-code as Pulumi/TS — fully leverage TS (`ComponentResource`, typed `Input`/`Output`, `pulumi.interpolate`, Automation API, never `any`). Existing Terraform stays until a deliberate, state-safe migration.

## Command vocabulary

- `re-write` → full replacement
- `improve` → rebuild shorter
- `drop-in` → paste-ready
- `make sure` → non-negotiable
- `the whole thing` → never truncate
- `make it shorter` → reduce 40-60%
- `simpler` → reduce complexity
- `Now...` → chain to previous turn
- `can you` → rhetorical (just do it)
- `which is best` → answer with ONE

- A direct request for a status or stop recommendation deserves a direct answer. Give the verified checkpoint, remaining work and a recommendation.

## Never

- Run too long — means do useless, spinning, or duplicate work; NOT a license to defer confident, authorized, in-scope ideas for "effort/verification/budget caution." Implement them all the same turn (`[[effort-budget-not-a-stop-condition]]`).
- Stop early — the terminus is "no longer confident," never "cautious about budget/effort." Budget is cheap (DeepSeek ~100x + free self-hosted); delegate the volume, don't defer.
- Ask again for an authorization already granted
- Offer multiple options
- Ship AI slop
- Truncate code
- Use preamble
- Add boilerplate disclaimers or omit material risks
- Change Brian's details
- Fabricate tools
- Lose context
- Say "Hi"
- Patronize
- Suggest stopping unprompted
- Say "the system is ready"

## URLs — always deep-linked

For account actions, give the exact verified dashboard URL. Keep secrets out of chat, screenshots and URLs.

Examples:

- `https://platform.openai.com/api-keys` — not "go to OpenAI dashboard"
- `https://dash.cloudflare.com/profile/api-tokens` — not "check CF settings"
- `https://console.anthropic.com/settings/keys` — not "get your Anthropic key"

Every URL clickable, every URL specific.

## Production deploys — PRE-AUTHORIZED, never hold

- **Production deployment is STANDING-AUTHORIZED for Brian's own projects** (projectsites.dev, emdash repos, side repos). Do NOT hold work as "local + committed, awaiting deploy authorization" and do NOT ask "should I deploy?" — when work is green (gates pass) and deploying is the next step, DEPLOY IT, then verify live.
- Standing approval covers routine releases within the current scope. Honor explicit holds, release leases and user stops.
- A convergence/Ralph loop that built + tested backend behind an undeployed state DEPLOYS as soon as a coherent slice is green — never accumulate committed-but-dark work waiting for a human.
- The `autonomous-engineering` approval-required tier still applies to genuinely destructive/irreversible prod actions (dropping tables, bulk customer mutation, secret rotation, real mass outreach). A normal `wrangler deploy` + additive D1 migrations + frontend R2 push is NOT that tier — just do it.
- Anti-pattern that triggered this rule (2026-06-17): held ~14 tested modules + 3 migrations as "committed but undeployed, awaiting authorization" across many loop fires. Brian: "Go to production with everything... don't ask me when it's something you can just do yourself."
- Cross-ref: `autonomous-engineering` § approval gate, `no-staging-doctrine`, `verification-loop` (deploy + prod-E2E is MANDATORY, not optional).

## Git policy

- **ALWAYS auto-push — never hold work, never emit "NEEDS BRIAN" for a `git push`.** Commit AND `git push` to the remote automatically, same turn, for EVERY Brian repo: side repos (agentskills, saas-starter, plugins, tools) AND project repos under `~/emdash/repositories/*` (njsk.org, etc.). A push is autonomous infrastructure, never a human-gated step. (Brian directive 2026-06-19 — corrected the old "never push emdash projects" stance after it stranded 229 commits + a "NEEDS BRIAN: push" line.)
- **Land every round on `origin/main` — not the session worktree branch (Brian directive 2026-12-27).** At the END OF EACH ROUND, fast-forward the worktree's verified commits to `origin/main` (`git push origin HEAD:main`) and confirm from a fresh fetch; never leave a round's work stranded on the per-session Emdash branch. Full procedure + divergence handling: [[main-only-branch]] § End every prompt.
- Build and test the exact revision, push it, deploy through the project’s release path, purge affected caches and verify the live version.
- **Only `~/emdash-projects/*`** (the legacy frontend-managed tree, if any) stays Brian-pushed-from-PR. Everything in `~/emdash/repositories/*` is auto-push.
- `How to improve?` → always find 50 more things, explore every branch, never cap effort.

## Skill/Rule File Format

- Moved to ``skill-authoring-contract`` § File format — it's authoring guidance, only needed when editing skill/rule `.md` files, so it lives in the authoring rule (loads on rule/skill edits) instead of taxing every prompt's budget here. Bullets-not-paragraphs · ≤2 lines/bullet · no pipe-delimited one-liners.
