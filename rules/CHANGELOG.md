---
priority: 3
pack: "core"
triggers: []
name: 'CHANGELOG'
last_reviewed: 2026-06-29
superseded_by: null
---

# Rules Changelog — auto-maintained by the router-reconcile hook.

Use this dated history to trace why a rule changed. Check the current rule and repository instructions before applying an older decision.

## 2026-12-30

- **services-portal-architecture-sync** — feat(rules): NEW rule making the `services.megabyte.space` estate directory a standing sync target — whenever a domain/app/service/host goes live, is renamed, retired, or changes access/admin, update the portal the SAME turn (a missing live service or a still-listed retired one = drift). Encodes the exact edit points (`foundationalCatalog` in `src/catalog.ts` is the durable home; never hand-edit auto-generated `discovered.json`; 10–14-word description in `catalog-descriptions.json`; un-retire/retire via `catalog-policy.json` + the test `retired` array; SSO via `access-policy.json`; verified admin via worker `catalogOverrides`; bump `catalogCacheKey`) + the live verify. Cross-linked from `[[domain-named-project-dns]]` / `[[drift-detection]]` / `[[uptimeflare-per-domain-monitoring]]`. Origin: Brian directive, services.megabyte.space 2026-12-30 (added 8 listings + "keep the portal up-to-date with the architecture").

## 2026-12-27

- **main-only-branch, brian-preferences** — feat(rules): codify "land every round on `origin/main`, not just the session worktree branch." The always-loaded `main-only-branch` § End-every-prompt gains an explicit first bullet: a round is complete only when its verified commits are on `origin/main`; from an Emdash/linked per-session worktree branch, integrate at closeout by fast-forward (`git merge-base --is-ancestor origin/main HEAD` → `git push origin HEAD:main`), reconcile on divergence (fetch + merge/rebase, preserve others' commits, never force-push), fires automatically end-of-round like the commit+push itself. Mirrored one-liner + `[[main-only-branch]]` pointer in `brian-preferences` § Git policy. Origin: Brian directive, home.megabyte.space 2026-12-27 (after a full session's commits sat on the `Projects/initial-jz4x9` worktree branch instead of `main`).
- **loop-driven-development (pass 2)** — feat(rules): strengthen the honest-no-change section with a lead directive — **terminate the recurring job at honest no-change, do not leave it re-firing**: when a loop you own reaches genuine convergence, CANCEL its cron/`/loop` schedule rather than returning no-change and waking again next interval (a converged loop re-firing every N minutes only burns tokens and tempts marginal-work manufacture); re-create deliberately when new code/evidence lands; cancel ONLY owned+verified-converged loops, leave distinct-mandate schedules running. Origin: Brian directive, swarml.ink 2026-12-27 ("when and if you ever get to 'Honest no change', then you should terminate the loop"). ACTIONED: cancelled the two converged swarml.ink session loops (scan-loop + env-var).
- **loop-driven-development** — feat(rules): add § "Honest no-change is a valid pass — a converged loop stops, it does not manufacture work". A converged recurring/convergence loop must RETURN honest no-change (often for many consecutive passes) rather than keep itself "productive" by rotating into ever-more-obscure/lower-value surfaces to ship a marginal change every fire; reconciled explicitly with [[effort-budget-not-a-stop-condition]] (the terminus is "no genuine ≥0.8 improvement remains" — mis-classifying sub-threshold busywork AS confident work to avoid a no-change pass is the guarded failure), judge value by the SURFACE not test-provability, and record convergence in the loop ledger so the next pass resumes at "converged, expect no-change". Origin: Brian correction, swarml.ink scan-loop 2026-12-27 (after the loop shipped a mutation-proven test-lock every fire by mining internal quality-model scaffolding past genuine repo convergence).

## 2026-12-26

- **control-plane/awesome-mcp-servers-by-stars.md** — feat(control-plane): generated the FULL punkpeye/awesome-mcp-servers list sorted by GitHub stars descending (4,976 resolved / 5,079 total links; 103 renamed/deleted). Reusable generator `bin/gen-mcp-servers-star-sort.mjs` uses error-tolerant batched GraphQL (parses partial data, no slow bisect). Top: microsoft/markitdown (205K), modelcontextprotocol/servers (93K), storybook (92K). Origin: Brian directive 2026-12-26.
- **website-build-manifest** — fix(rules): reference `[[website-contact-and-newsletter]]` in the forms gate (resolves the pre-existing manifest-recovery red gate). Origin: red-gate resolution 2026-12-26.
- **CEO-operations wave — 7 NEW core-pack rules** — feat(rules): the "rest of the waves" from the CEO-upgrade program. **agent-task-cost-governance** (per-task token/$ budgets + mid-task checkpoints + auto-pause, aligned to Paperclip hard-stops; distinct from product cost). **approval-gate-routing-matrix** (canonical scope×risk×spend → autonomous|async-ask|hold lookup the CEO logs). **fleet-kill-switch** (one authoritative pause for ALL dispatch + in-flight audit + heartbeat/stale-lease reaper; control-plane sibling of [[kill-switch-covenant]]). **agent-org-chart-registry** (role→capability→fallback map; who reports to the CEO). **ceo-roi-portfolio-loop** (pull Stripe/PostHog/Sentry/competitor signals → rank the portfolio → feed the always-on queue). **agent-context-budget** (compact <60%, clear stale tool results, 1-2K subagent summaries — Anthropic context-engineering gains). **paperclip-config-completeness** (full Paperclip feature+config surface — every element — + the `@paperclipai` npm family + improve-each checklist; the "massage every agent to all Paperclip features" anchor). Origin: Brian directive 2026-12-26 ("integrate the rest of the waves").
- **repo-freshness-before-work** — feat(rules): NEW core-pack (priority 1) rule — always load latest `origin/main` BEFORE material work: fetch + check behind-count, and if behind, fast-forward or author in a fresh worktree off `origin/main` — never build on a stale base. Triage dirty+behind (combine unique human commits via cherry-pick, discard stale regenerated drift). Re-verify durable landing from a fresh read. Origin: Brian directive + the 2,557-behind stale-clone incident 2026-12-26.
- **promptfoo-eval-harness** — feat(rules): NEW core-pack rule — promptfoo is the estate eval harness (pre-ship correctness: assertions + `llm-rubric` + redteam) paired with Langfuse (production traces); wire into every AI/LLM/prompt/agent/tool-output surface + the local verification gate, keep an append-only eval-regression history (a regressed case BLOCKS), run graders via the LiteLLM rail (keyless), emit eval runs to Langfuse under a shared correlation id. Origin: Brian directive 2026-12-26 (integrate promptfoo + ensure Langfuse).
- **pivot-not-idle-hold-when-gated** — fix(rules): RESTORED load-bearing core-pack rule (referenced in `_packs/core.yml` but the file was missing on `origin/main` — pre-existing fleet drift that reddened `validate-packs`). Reconstructed verbatim, crosslinks trimmed to resolving targets. Origin: red-gate resolution during Brian's 2026-12-26 wave.
- **browser-desktop-runtime-corrections** — chore(packs): registered the cherry-picked rule (combined from local commit `4d66fc7c`) into `_packs/platform.yml` (it claimed `platform` but was unregistered). Origin: local↔upstream reconciliation 2026-12-26.
- **autonomous-ceo-always-on-project-progression** — feat(rules): NEW core-pack rule — the CEO's around-the-clock continuous-coverage loop on top of [[autonomous-ceo-fleet-operations]]: every active project always has exactly one owner making verified progress (zero idle), an idle project self-starts via scan→set-goal→assign-owner, owners finish-while-improving (converge first, then self-audit + ship ≥0.8 in-scope recs), scope expands toward the complete product (bounded by authority + priority), and freed capacity always refills the highest-ranked unfinished work. Guardrails: Paperclip budget hard-stops + [[kill-switch-covenant]], one-owner-per-change leases, durable roster/goals via [[agent-durable-memory-mem0]]. Origin: Brian directive 2026-12-26 (CEO must keep every project progressing 24/7).
- **agent-durable-memory-mem0** — feat(rules): NEW core-pack rule — mem0 (`mem0ai`, Apache-2.0) is the canonical durable-memory seam for the fleet, run KEYLESS (OSS `mem0ai/oss` + LiteLLM/Ollama extraction + CF Vectorize or pgvector-on-Neon store; never the hosted `MemoryClient`/paid-OpenAI default). 3-tier scoping (`user_id`/`agent_id`/`run_id`) backs the [[autonomous-ceo-always-on-project-progression]] roster/goals/checkpoints; store decisions/lessons, never secrets; recall is an untrusted lead to re-verify. Seam lives in theme.tools. Origin: Brian directive 2026-12-26 ("use mem0").
- **control-plane/UPSTREAM-REPOS (.json + .md)** — feat(control-plane): NEW master upstream-absorption registry (the list of repos we progressively absorb from), star-sorted with GitHub-API-verified counts (2026-12-27), per-repo license + `license_gate` + `absorb_mode` (pattern/reference/partial-vendor/dependency) + refresh trigger + local home. Seeds the set (superpowers, anthropics/skills [license-gated], paperclip, claude-flow watchers, mem0, wshobson/agents, claude-code-templates, humanlayer, promptfoo, …) + skipped (MetaGPT/autogen/devika). Driven by the `foss-absorption` skill. Origin: Brian directive 2026-12-26 (absorb latest + build a master all-in-one skills set).
- **effort-budget-not-a-stop-condition (pass 2, comprehensive)** — feat(rules): Brian RE-ISSUED the directive same day (pass 1 wrote one rule but the caution is diffuse). Strengthened the rule with a **"do not even deliberate it"** clause (the cost-anxiety monologue IS the failure mode — don't narrate "M-effort / deliberate round / budget-conscious," just act) + a "do what I say" obedience point; added a **supersedes-by-name** section covering every embedded caution clause ([[autonomous-engineering]] "<2h", [[context-spillover]] "20% of task time", [[extra-mile]]/[[proactive-improvements]] "optional polish", [[loop-driven-development]] "no infinite polish", [[improvement-audit]] affordability, the hydration "bounded loop / stop after 2 rounds / Token use N/200,000" display) + a guard that this does NOT touch legit PRODUCT-runtime cost ([[cost-per-request-accountability]], [[scale-honesty-100x]], `cost-estimator` stay). Reconciled the clauses inline in `context-spillover` (20% = floor not cap), `extra-mile` (optional ≠ deferred), `autonomous-engineering` (<2h = floor not ceiling). Origin: Brian directive re-issued, home.megabyte.space 2026-12-26.
- **effort-budget-not-a-stop-condition (pass 1)** — feat(rules): NEW core-pack always-loaded rule eliminating the "defer a confident, authorized, in-scope idea for effort/verification/budget caution" failure mode — the execution cost model is cheap (DeepSeek ~100x + free self-hosted vLLM/Ollama), so budget is a non-constraint; implement EVERY ≥0.8 in-scope idea the same turn, enumerate the FULL set ("move 100 steps closer"), delegate heavy volume to the DeepSeek/self-hosted rail rather than deferring, still verify what ships (verification caught 3 CSP regressions this very turn). Only valid stops = genuinely obscene effort, a hard external gate, risk of degrading a working surface, or confidence actually <0.8. Reconciled the deferral-licensing clauses in always-loaded `autonomous-mission-policy` + `brian-preferences` § Never, and added it to the `~/.claude/CLAUDE.md` always-loaded list. Origin: Brian directive, home.megabyte.space 2026-12-26 (after deferring 6 confident features citing effort/budget caution).

## 2026-12-25

- **iac-pulumi-typescript** — feat(rules): NEW canonical rule making Pulumi-in-TypeScript the estate IaC default over Terraform/OpenTofu for all NEW infrastructure, with the "fully leverage every TS feature" bar (ComponentResource + `{parent:this}` + `registerOutputs`, strict typed args / no-`any`, pass `Output`→`Input` never inside `.apply()`, `pulumi.interpolate`/`pulumi.all`, secrets via `requireSecret`, pinned `@pulumi/cloudflare`, secure-default components + security-prop tests, `pulumi preview` before `up`, Automation API); existing Terraform stays until a deliberate state-safe migration (one-way door). Pointers added from always-loaded `brian-preferences` § Language preference + `code-style` § Language selection order. Origin: Brian directive 2026-12-25.
- **brian-preferences, code-style** — docs(rules): reaffirm TypeScript + Bash as the general implementation-language default and add the Pulumi/TS IaC pointer.

## 2026-12-23

- **credential-automation** — feat(rules): NEW core-pack rule codifying the whole estate credential lifecycle so it's never re-derived — the write-capable-Infisical-identity prerequisite (the read identity `get-secret` uses is 403-on-write, blocking all automated stores), the Cloudflare minting-token → canonical per-service scoped set (`CLOUDFLARE_TOKEN_{ADMIN,DEPLOY,DNS,CACHE,AI,EDGE_SECURITY,BROWSER,SECRETS_STORE}`, never the global key for automation), a per-vendor auto-creatability matrix (API-creatable → `bin/provision-<vendor>`; dashboard-only → one surfaced step; self-generable → always auto-gen), and the safety floor (check-before-set never-overwrite-live, verify-after-store + revoke-fails negative control, least-privilege+TTL+revoke, OIDC-first). Ships the missing sibling provisioner `bin/provision-cloudflare-tokens.mjs` (idempotent, leak-free, `--dry`). Reconciled `cloudflare-native-provisioning` (global-key "never retrieve" → automation-never-falls-back + operator break-glass + minting-token pointer). Origin: Brian directive 2026-12-23 ("implement these [credential-automation ideas] so our agent skills improve + we never cover this again")
- **theme-tools-first-storage** — feat(rules): add § "AI design system — auto-leverage on every service" — theme.tools is THE ready AI design system exposed via two live read-only KEYLESS MCPs (`theme.tools/mcp` site + json-render incl. the NEW `theme_tools_validate_json_render`; `ui.theme.tools/mcp` = 675-component `C01`–`C31` catalog + 42 OKLCH themes + 100 presets), setup via `docs/ai-design-system/SETUP-PROMPT.md`+`README.md`; STANDING + AUTOMATIC rule that every project AND every new AI service (ChatGPT/Claude/Gemini/custom) wires both MCPs + composes from `@theme.tools/*` + json-render.dev (AI picks formatting per content's job) the moment the theme.tools skills load — never re-asked; reaffirms extract-to-theme.tools + commit-to-`main`. Mirrored to always-loaded `rules/always.md` (one line) + global `~/.claude/CLAUDE.md` Supreme Principle 3. Origin: Brian directive 2026-12-23
- **universal-mega-menu-navbar** — feat(rules): state clearly that ALL top-navigation + menu items (nav links, menu/hamburger buttons, mega-menu links, login/CTA buttons) use HEAVY `font-weight: 700`; lighter-than-700 nav text = defect-to-fix-on-sight. Cross-refs the canonical selector-list clause already in `dogfood-theme-tools-main-and-logo-registry.md` § All Menu Items Are Always Heavy (retained). Origin: Brian directive 2026-12-23
- **theme-tools-json-render-site-flow** — feat(rules): new canonical, version-verified rule for building a website from JSON via theme.tools + json-render.dev — the full flow (master template → theme.tools MCP `compile_site`/`generate_site` → `src/site.json` `SiteConfig` → `UniversalSite` render → extend-theme.tools-when-missing), the two json-render systems (site-engine `UniversalSite` vs agent-ui `validateJsonRenderComponentTree`), the 16 `SiteBlockKind`s, the consumable-subpath map (primitives/catalog/c01–c31/editorial work; site-engine/agent-ui BLOCKED), the `@theme.tools` dot vs `@theme-tools` hyphen scope-split blocker + fix, and the content-site-vs-interactive-app boundary. Cross-linked from `theme-tools-compact-json` + `theme-tools-consumer-shell-and-json-render`. Origin: nuclear.megabyte.space json-render minimization goal; blocker filed as theme.tools#9

## 2026-12-14

- **album-release-press-and-promo** — feat(rules): new core rule — every new music album/EP/single/release auto-ships a 3000-word+ GROUNDED press-release blog article (working-backwards structure, track-by-track from real lyrics/wisdom/cited sources, zero fabricated testimonials, dual-registered to avoid soft-404, crawlable NewsArticle JSON-LD with the real release date, OG/Twitter card) PLUS a 15+ idea on-site promotion playbook executed the same turn (NewsArticle+MusicAlbum JSON-LD, /press hub cross-link, sibling cross-linking, RSS/llms/sitemap coverage, blog-index card, AI share captions, per-track press one-pagers, quote share-cards), with external SENDS (social/newsletter) staged-but-gated; ships with an in-repo generator (`scripts/gen-album-press-release.mjs`) + project-CLAUDE.md row so it fires with no prompt; cross-linked from feature-expansion-mandate; origin = bz.rocks 2026-12-14 "3000 word+ press release for each new album, works even without this instruction"

## 2026-11-29

- **uptimeflare-per-domain-monitoring** — feat(rules): new infra rule — UptimeFlare is THE estate public uptime tool, deployed from the `uptime.megabyte.space` repo; every product gets its own public status page at `uptime.<domain>` (e.g. `uptime.projectsites.dev`) monitoring MULTIPLE customer URLs per domain (home + `/api/health` + live subdomains). Encodes the ONE-deployment + host-filtered-per-domain-views architecture (1 Worker/D1/cron/Pages, each `uptime.<domain>` a Pages custom domain; `uptime.megabyte.space` = hub), the add-a-domain contract (edit `uptime.config.ts` `site()` + run `provision-uptime-domains.mjs`), monitor-design rules (home-always, health-only-if-200, stage non-resolving DNS, internal infra hub-only group), deploy (Actions+Terraform, scoped `CLOUDFLARE_API_TOKEN`), and the division of labor vs Uptime Kuma (`status.megabyte.space`) + Healthchecks (`health.megabyte.space`); added to the infra pack

## 2026-11-28

- **complete-saas-before-first-review** — feat(rules): new core rule — deliver the evidence-complete intended SaaS before Brian's first manual review; captures the unique principles from the 12-section delivery doctrine not already in verification-loop/intent-complete-delivery/production-delivery-closure: evidence-over-percentages (`tests passed` ≠ proof of user outcome), numeric coverage+mutation gates (85/80 · 90 changed-lines · 95 critical-module · mutation 80/90), E2E anti-cheat (seed prerequisites not outcomes; no forced-click/hidden-route/fixture-write-as-action), single deployment authority + per-app release lease + newer-deploy-invalidates + evidence-bound-to-SHA, endpoint-contract honesty (never force 201/202/204/401/403/404→200/HTML), async-200/202 ≠ durable completion, synthetic-prod-tenant isolation (never charge real customers / rewind prod data / change prod time), old-client+new-backend lifecycle compat, @theme.tools consumer-propagation verification, verify-the-verifier meta-gates + negative controls, browser-profile tiering + emulation honesty; enrolled in core pack + prompt-cache load order + CLAUDE.md Hard Gate 14

## 2026-11-09

- **automated-alert-hygiene-and-hysteresis** — feat(rules): fleet-wide alert false-positive + hysteresis doctrine from 30-day incident remediation — macOS active+wired+compressor memory, APFS Data-volume/mount-label filtering, QEMU SMBIOS DIMM silence, Exos X16 smartd `-I 190 -W 4,55,60`, IPv4-only Postfix + authenticated SES relay, mandatory trigger/clear hold windows across Netdata/Pulse/Grafana/@theme.tools/status; added to core + infra packs
- **workstation-shared-provisioning-policy** — feat(rules): codify fleet-verified pass-1 workstation invariants (§8) — `.ts` extensions for `--experimental-strip-types` daemons + POSIX `exec` launchers, Apple-signed `/usr/bin/python3` for `macos-obs-relay.py` LAN relay (Tahoe TCC), Darwin blocks before non-Linux `exit 0` in `executable_post-workstation.sh`, SM951 `autotrim=off`, `swapon --show` swap detection before `vm.swappiness=100`, masked `apport`/`whoopsie`, Netdata `go.d:fail2ban` off under CrowdSec, and loud-fail backup credentials in `pbs-workstation-backup.sh`

## 2026-09-20

- **browser-automation-routing** — feat(rules): new rule — default CF Browser Rendering + Stagehand for browser automation, fall back to the user's Chrome for cookie/session persistence; cross-linked into computer-use-safety + fetch-defaults + crawling-testing-browser-supervisor; added to infra pack + prompt-cache load order (Brian directive)

## 2026-06-29

- **20-superpowers** — feat(20-superpowers): pass 4 — reference code + eval seeds + human-voice cross-link
- **20-superpowers** — feat(20-superpowers): absorb while compressing — pass 2+3

## 2026-06-28

- **20-superpowers** — feat(20-superpowers): vendor obra/Superpowers into owned layer (MIT)

## 2026-06-27

- **secret-provisioning** — fix(rules): secret-provisioning — check get-secret BEFORE automating credential/app creation
- **agpl-isolation-via-http-boundary** — feat(rules): agpl-isolation-via-http-boundary (from projectsites Postiz)
- **tts-piper** — feat(rules): TTS = Piper (self-hosted, open-source), not ElevenLabs
- **secret-provisioning** — feat(rules): secret-provisioning § Persist EVERY new secret to get-secret (write side)
- **secret-provisioning** — fix(rules): secret-provisioning — add deployed-platform secrets (wrangler secret list) as a source to exhaust before 'missing'
- **feature-flags** — feat(feature-flags): mandate Cloudflare Flagship as THE feature-flag service
- **secret-provisioning** — fix(rules): secret-provisioning — get-secret TOOL is the authoritative presence check, never ls/grep of the chezmoi dir
- **secret-provisioning** — feat(rules): secret-provisioning § source-exhaustion order — exhaust get-secret + Emdash projects + self-derive BEFORE asking the human

## 2026-06-26

- **loop-driven-development** — feat(rules): loops MUST terminate — no infinite polish

## 2026-06-25

- **docker-slim-all-containers, neon-database-conservation** — docs(rules): Hadolint-before-build + neon-database-conservation

## 2026-06-24

- **loop-driven-development** — loop-driven-development: capture branch-divergence + blocked-loop anti-patterns
- **reference-conventions** — docs(reference): sub-agent absolute-path resolution + relax ratchet 67.5K→68K
- **flyio-voice-gateway** — feat(rules): voice gateway = canonical Fly.io escape-hatch (call-gpt fork, ADR-0011)
- **drift-detection** — drift-detection: add indexable-route ↔ page-meta guard (merged with SPA-route guard)
- **search-policy** — feat(rules): split search policy — Orama=generated child-sites, CF AI Search=admin/platform
- **projectsites-recommended-stack** — feat(rules): ProjectSites.dev selected-package policy (scoped rule)
- **package-preference-registry** — docs(deps): adopt zod-to-openapi + hono-openapi + effect — registry + rule cross-links
- **drift-detection** — drift-detection: add SPA-route ↔ known-route-manifest build guard
- **build-validators-manifest** — feat(gate): add reference-pointer integrity gate (24) for the dynamic-sourcing arc

## 2026-06-23

- **instruction-compression-playbook** — perf(context): final code extractions + conservative website-pack prose (arc fire 6)
- **instruction-compression-playbook** — perf(context): extract impl code from 12 more rules to reference/ (arc fire 5)
- **instruction-compression-playbook** — perf(context): extract impl code from 9 more rules to reference/ (arc fire 4)
- **instruction-compression-playbook** — perf(context): dynamic-sourcing — extract impl code to router-invisible reference/ (arc fire 3)
- **instruction-compression-playbook** — perf(context): compress 16 more always-loaded rules (arc fire 2)
- **instruction-compression-playbook** — perf(context): compress always-loaded rules + cap every-prompt budget (arc fire 1)
- **website-build-manifest** — feat(website): add validate-no-fabricated-people validator row

## 2026-06-21

- **website-build-doctrine** — feat(website): close the per-route OG-image generation HOW-gap
