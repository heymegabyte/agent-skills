> Resumable program scope. `[x]` = done + verified this run; `[ ]` = queued (owner change in design.md). One verified slice per cycle; `ledger.json` holds evidence.

## 0. Foundation (this cycle — DONE)

- [x] 0.1 Locate + extract `theme-agent-kit.zip` (Downloads) → `~/emdash/repositories/theme-agent-kit`; read PLAYBOOK (8 sections).
- [x] 0.2 Confirm idea library: `node query.mjs --stats` → 5,000 ideas (catalog/discovery/mcp/quality/standards × 1,000).
- [x] 0.3 Identify canonical agent-skills copy (plugin dir, 0/0) vs stale clone (ahead 6/behind 2170 — avoid).
- [x] 0.4 Reconcile PLAYBOOK §§ against existing OpenSpec changes (design.md table) — no duplicate umbrella.
- [x] 0.5 Seed durable evidence ledger (`ledger.json`, evidence.example.json shape).
- [x] 0.6 §1 denominator ENUMERATED (cycle 2): 88 repos / 4 authorized orgs / **80 active first-party**, 100% paginated via `gh api` — program no longer uses a sample. ~40-50 domain-named sites; 123 local clones.

## 1. Semgrep starter checks (§6 — DONE this cycle)

- [x] 1.1 `bash rules/verify.sh` in the kit with real Semgrep 1.165.0 → **3/3 ✓** (closes the kit's "unverified" gap).
- [x] 1.2 Canonical `semgrep-rules/theme-tools/` (3 rules + `fixtures/`) + CI-safe `verify.sh` (missing CLI → 127, never a masked pass).
- [x] 1.3 Re-validate in new home → 3/3 ✓ each. README documents the 3 classes + the §6 closeout ritual.
- [x] 1.4 Link from `rules/lint-doctrine.md`.
- [ ] 1.5 Report-only baseline scan on representative app/CI targets; then promote to a blocking `bin/lint-all.sh` gate after independent review (maturity ladder). Scope `render-boundary`'s `renderSpec` to each repo's real json-render boundary.

## 2. Queued slices (next cycles — owners in design.md)

- [x] 2.1 §7 **Knip + jscpd baselines (DONE cycle 2)** — `knip@6.57.0` (theme.tools, 60 ws, normal+strict) + `jscpd@5.4.4` (theme.tools 10.95% dup / 11351 pairs; agent-skills/bin 0.56%); raw reports in `~/emdash/repositories/theme-agent-kit/evidence/`. Review-only — deleted nothing. (npx, no dep pollution.)
  - [~] 2.1a theme.tools `knip.json` SHIPPED (baseline, `5db4ece0d`): artifact ignores (storybook-static/docs/evidence/test-results/dist/generated) + `ignoreExportsUsedInFile`. Measured delta: unused files **1802→1769** (−33). FINDING: artifacts were NOT the bulk — the remaining ~1769 files + 1032 unused exports + 725 unlisted deps need per-workspace `entry` tuning (package.json `exports`/`main` resolution across 60 ws) + genuine orphan review. That per-workspace real-signal pass is the next sub-slice.
  - [x] 2.1b @angular drift VERDICT (cycle 4): CONFIRMED real dual-framework drift — a full **Angular + Spartan UI** field-service dashboard lives in `@theme.tools/ui` at `packages/ui/src/field-service/dashboard/` (**214** `@angular/*` import lines across admin/crew/settings/calendar/bookings/jobs + `hlm-*` Spartan components + app.config/routes/http.interceptor/role.service; `@angular` undeclared in any package.json = knip's 725 "unlisted"). CONTRADICTS the React-19-only / NO-Angular / NO-Spartan theme.tools mandate. Also found a transient-named file (`wave4-partner-readiness.service.ts`) violating naming-no-transient-prefixes.
  - [ ] 2.1b-fix ARCHITECTURE DECISION (not blind-delete — review-before-removal, `approval-required`: a possibly-live feature + major subtree): decide migrate-to-React-19 vs quarantine/remove the `field-service/dashboard` Angular app; whichever, it must leave `@theme.tools/ui` React-only. Verify no live consumer imports it before any removal.
  - [ ] 2.1c Consolidate 3 verbatim cross-package dup blocks (one-canonical-seam): `field-service-platform-standards.ts` 937L (agent-ui↔shared-utils), `field-service-checklists.ts` 848L (forms↔scheduling), `theme-tools-platform-suite.ts` 815L — REVIEW + green consumer tests BEFORE deletion.
  - [~] 2.1d Deep-check responsibility SHIPPED (cycle 6): `bin/deep-check-knip-jscpd.sh` — pinned knip@6.57.0 + jscpd@5.4.4, review-only (deletes nothing), saves dated raw reports, CI-safe (missing CLI → exit 127, never a masked pass), `--dry-run`/`--mode`/`--out`/arg-guard. Verified: `bash -n` OK, shellcheck clean, shfmt clean, `--dry-run` + missing-`--repo`→exit-2, AND a REAL end-to-end `--mode jscpd` run (exit 0, dated JSON report saved, summary extracted) — proven beyond dry-run. FINDING (new): agent-skills itself measures 12.64% clone-dup / 2877 clones (likely vendored mcp-servers + skills type boilerplate; review-before-dedup, not acted on). Schedule-AGNOSTIC (the registered responsibility, NOT a new scheduler — reuse existing per §7). Remaining: point the existing independent scheduler at it (knip weekly / jscpd monthly) + add the cross-repo duplicate fixture.
- [~] 2.2 §4 **Per-checkout browser MCP** — RECONCILED + BLOCKED-on-restart (cycle 5). Findings: (a) `chrome-devtools` + `playwright` appear in `~/.claude/settings.json` allow-list but are NOT connected as active MCP servers in this session (ToolSearch registry exposes only `browsermcp` + `cua-driver`). (b) Reconciliation verdict: user-scope entries launched `--isolated` already satisfy §4's isolation intent for every checkout — blanket per-checkout `--scope local` duplication is unnecessary churn; add a local entry ONLY where a checkout needs a pinned different version. (c) PROOF is BLOCKED in-session: the named MCPs aren't connectable here, and `browsermcp` drives the user's real Chrome (violates §4 "no personal browsing session / fresh profiles"). **Resume:** `claude mcp add --scope local --transport stdio playwright -- npx -y @playwright/mcp@<pin> --isolated` + `… chrome-devtools -- npx -y chrome-devtools-mcp@<pin> --isolated --no-usage-statistics`, RESTART the session (MCP loads at startup), then navigate a live estate site → query by role → screenshot (Playwright) + record a trace (Chrome DevTools) → save sanitized evidence. (cua-driver `browser_prepare` isolated_new is the §4-compliant fallback if the named MCPs stay unavailable.)
- [ ] 2.3 §4 **Storybook MCP** — `@storybook/addon-mcp` locally (match installed Storybook); publish docs-only `/ui/mcp` at `theme.tools/ui/mcp` from the same build's manifests; protocol handshake/discovery/call checks. Consolidate Theme.Tools hostnames under `theme.tools/*`.
- [ ] 2.4 §5 **json-render path** — Extract→Define→Bind→Compare→Migrate→Release; typed catalogs/registries/adapters; route parity in reversible waves (extend `verify-theme-tools-adapter`).
- [ ] 2.5 §6 **fast-check** property tests (catalog/version/layout/state/async/codemod) with saved shrunk seeds.
- [ ] 2.6 §2/§3 extend `route-typed-engineering-workflow` + prompt hints; install `ast-grep` + `codegraph` (not present); verify RTK + Context-Mode + Serena.
- [~] 2.7 §6 **Semgrep closeout (ongoing ritual)** — cycle 4 added a 4th engine-validated rule `theme-transient-prefix-name` (`transient-prefix.yaml` + fixtures, verify.sh 4/4) from a REAL theme.tools finding (`wave4-partner-readiness.service.ts`); false-positive review: 3 TP on the real file, 0 FP on a clean 76-file package. Continues each run.

## 3. Program closeout (gated)

- [ ] 3.1 All scoped repos/sites/exports accounted for; checks green; two independent review passes; second bootstrap is a no-op. Report **complete** only when the denominator reconciles — else **blocked**/**paused** with evidence + resume command.
