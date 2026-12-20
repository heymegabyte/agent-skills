> Resumable program scope. `[x]` = done + verified this run; `[ ]` = queued (owner change in design.md). One verified slice per cycle; `ledger.json` holds evidence.

## 0. Foundation (this cycle — DONE)

- [x] 0.1 Locate + extract `theme-agent-kit.zip` (Downloads) → `~/emdash/repositories/theme-agent-kit`; read PLAYBOOK (8 sections).
- [x] 0.2 Confirm idea library: `node query.mjs --stats` → 5,000 ideas (catalog/discovery/mcp/quality/standards × 1,000).
- [x] 0.3 Identify canonical agent-skills copy (plugin dir, 0/0) vs stale clone (ahead 6/behind 2170 — avoid).
- [x] 0.4 Reconcile PLAYBOOK §§ against existing OpenSpec changes (design.md table) — no duplicate umbrella.
- [x] 0.5 Seed durable evidence ledger (`ledger.json`, evidence.example.json shape).

## 1. Semgrep starter checks (§6 — DONE this cycle)

- [x] 1.1 `bash rules/verify.sh` in the kit with real Semgrep 1.165.0 → **3/3 ✓** (closes the kit's "unverified" gap).
- [x] 1.2 Canonical `semgrep-rules/theme-tools/` (3 rules + `fixtures/`) + CI-safe `verify.sh` (missing CLI → 127, never a masked pass).
- [x] 1.3 Re-validate in new home → 3/3 ✓ each. README documents the 3 classes + the §6 closeout ritual.
- [x] 1.4 Link from `rules/lint-doctrine.md`.
- [ ] 1.5 Report-only baseline scan on representative app/CI targets; then promote to a blocking `bin/lint-all.sh` gate after independent review (maturity ladder). Scope `render-boundary`'s `renderSpec` to each repo's real json-render boundary.

## 2. Queued slices (next cycles — owners in design.md)

- [ ] 2.1 §7 **Knip + jscpd "now"** — install (not present), pin versions, establish per-workspace Knip baselines (normal+strict) + jscpd scan across authorized roots incl. a cross-repo duplicate fixture; save scope/versions/filters/reports. Register one schedule each (reuse existing scheduler). **NEW change.**
- [ ] 2.2 §4 **Per-checkout browser MCP** — `claude mcp add --scope local` chrome-devtools + playwright (pinned, `--isolated`) per authorized checkout; prove a real trace + nav + screenshot. (User-scope today.) **NEW change.**
- [ ] 2.3 §4 **Storybook MCP** — `@storybook/addon-mcp` locally (match installed Storybook); publish docs-only `/ui/mcp` at `theme.tools/ui/mcp` from the same build's manifests; protocol handshake/discovery/call checks. Consolidate Theme.Tools hostnames under `theme.tools/*`.
- [ ] 2.4 §5 **json-render path** — Extract→Define→Bind→Compare→Migrate→Release; typed catalogs/registries/adapters; route parity in reversible waves (extend `verify-theme-tools-adapter`).
- [ ] 2.5 §6 **fast-check** property tests (catalog/version/layout/state/async/codemod) with saved shrunk seeds.
- [ ] 2.6 §2/§3 extend `route-typed-engineering-workflow` + prompt hints; install `ast-grep` + `codegraph` (not present); verify RTK + Context-Mode + Serena.
- [ ] 2.7 §6 **Semgrep closeout every run** — add/refine one tested rule per run where it prevents recurrence, else record why.

## 3. Program closeout (gated)

- [ ] 3.1 All scoped repos/sites/exports accounted for; checks green; two independent review passes; second bootstrap is a no-op. Report **complete** only when the denominator reconciles — else **blocked**/**paused** with evidence + resume command.
