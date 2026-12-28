# Design — engineering-standards kit adoption + PLAYBOOK reconciliation

## Canonical copy + sync safety

The authoritative `agent-skills` working copy is the **plugin dir** `~/.claude/plugins/heymegabyte-agent-skills` (`main`, 0/0 vs origin, clean — what live Claude Code loads). The `~/emdash/repositories/agent-skills` clone is a stale `[ahead 6, behind 2170]` divergent checkout and MUST NOT be edited/pushed (install.doctor-style stranded-clone trap). All authoring lands in the plugin dir.

## PLAYBOOK section → owning OpenSpec change (reconciliation, no duplicates)

| PLAYBOOK § | Concern | Owner change | Status |
|---|---|---|---|
| §1 scope/baseline/ledger | inventory, OpenSpec reconcile, durable ledger | **this change** (`ledger.json`) | ledger seeded |
| §2 integrate in skills | router/skills/control-plane, prompt hints, bin validators | `route-typed-engineering-workflow`, `align-fleet-generated-engineering-prompts` | existing — extend |
| §3 code/context routing | rg/rga/ast-grep/codegraph/Serena/RTK/Context-Mode/Repomix | `route-typed-engineering-workflow` | existing — extend |
| §4 browser + Storybook MCP | chrome-devtools+playwright `--scope local` per checkout; `@storybook/addon-mcp`; `theme.tools/ui/` + `/ui/mcp` | **NEW** (next slice; chrome/playwright are user-scope today, not per-checkout) | queued |
| §5 json-render path | Extract→Define→Bind→Compare→Migrate→Release; typed catalogs/adapters; route parity | `verify-theme-tools-adapter`, `require-theme-tools-library-consumption` (+ theme.tools-side changes) | existing — extend |
| §6 one-owner-per-check | Oxc/Oxlint, ESLint+tseslint, tsc, Stylelint, Shell, Oxfmt, **Semgrep**, fast-check | `verify-lint-bootstrap/history/hooks/reports`, `pin-node-in-isolated-lint-hooks`; **Semgrep starter = this change** | lint existing; semgrep NEW this slice |
| §7 scheduled deep checks | Knip (now+weekly), jscpd (now+monthly), Nx affected, 300s CI, 2 review passes | **NEW** (knip/jscpd not installed) | queued |
| §8 idea library | `query.mjs` + `ideas.jsonl` (5,000), select by trigger/tool | **this change** (reference retained) | available |

## This slice — Semgrep starter checks

- Three kit rules copied verbatim into `semgrep-rules/theme-tools/` (`unstable-key.yaml`, `render-boundary.yaml`, `masked-check.yaml`) + fixtures under `fixtures/`. Re-validated in place: **3/3 ✓** each (`semgrep --test`, 1.165.0).
- `verify.sh` is CI-safe: missing CLI → exit 127 (never a masked pass — it is itself an instance of the `theme-bash-masked-check` discipline).
- Advisory first (WARNING, maturity-ladder Detect→Surface). Promotion to a blocking gate in `bin/lint-all.sh` requires a report-only baseline on representative apps + independent review — tracked as a follow-up task, not done blind this cycle.
- `render-boundary`'s `renderSpec` symbol is illustrative; scoping it to each repo's real json-render boundary is part of §5 and is noted in the README + tasks.

## Decisions

- **No mega-umbrella change.** Each PLAYBOOK section keeps/gets its own owner (table above); this change owns §1 ledger + §6 Semgrep + §8 reference only. Parallelize across the owned changes.
- **Ledger over prose.** `ledger.json` (evidence.example.json shape) is the resumable state; each cycle appends items/checks with linked artifacts. Unknown = `null`; a scope is "verified" only with linked evidence.
- **Idea library** queried selectively per slice; recorded idea IDs go in the relevant item's `ideas[]`. (`--find semgrep|closeout` matched 0 this cycle; `--stats` confirms 5,000 across catalog/discovery/mcp/quality/standards.)
