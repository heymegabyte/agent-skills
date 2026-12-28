---
last_reviewed: 2026-12-14
superseded_by: null
name: "lint-doctrine"
priority: 2
pack: "core"
triggers:
  - "lint"
  - "autofix"
  - "format"
  - "pre-commit"
  - "semantic-release"
  - "commitizen"
paths:
  - ".eslintrc*"
  - "eslint.config.*"
  - ".prettierrc*"
  - "lefthook.yml"
  - ".commitlintrc*"
  - "commitlint.config.*"
  - ".github/workflows/**"
---

# Lint Doctrine

Every emdash project ships an **industry-leading lint+autofix stack** wired into lefthook + commitlint + commitizen + semantic-release. AI agents never hand-format what a deterministic linter can autofix faster. Emoji-prefixed conventional commits are mandatory.

## Source of truth — `templates/lint-stack/`

- All configs live once in `~/.agentskills/templates/lint-stack/`.
- Projects pull via `bin/install-lint-stack.sh <project-dir>`.
- Updates flow back same-turn per `prompt-as-training-signal`.

## Package philosophy — mainstream-only

- `@megabytelabs` / `@HeyMegabyte` GitLab packages are **PATTERN inspiration only** — never installed.
- Select compatible, maintained stable versions. Confirm engine and peer ranges together before changing pins.
- No `git+https` deps — every package must be on the npm registry. No private GitLab packages.

## The stack

### TS / JS / JSON / MD / CSS / YAML

- **oxlint** runs the first pass. ESLint 10 uses the flat config with `typescript-eslint` and `eslint-plugin-import-x`.
- Apply typed rules to TypeScript files when a root tsconfig exists. Keep `eslint-config-prettier` last.
- **Prettier 3** — `prettier@3` + `prettier-plugin-packagejson` + `prettier-plugin-organize-imports`.
- **Stylelint 16** — `stylelint-config-standard` + `stylelint-config-recommended` + `stylelint-config-clean-order`.
- **markdownlint-cli2** — MD013/MD025/MD033/MD036/MD040/MD041/MD045/MD060 off; MD024 siblings_only.
- **knip** — dead code / unused export / unused dep (local sweep).
- **jscpd** — duplicate detection (≤1% threshold).
- **dependency-cruiser** — architecture rules.

### Shell + ops

- **shellcheck** · **shfmt** `-i 2 -ci -bn` · **actionlint** · **yamllint** (line-length/document-start/truthy disabled) · **hadolint**

### Python

- **ruff** — check E, F, W and UP plus formatting. Configure import sorting separately.

### Code intelligence

- **semgrep** — The pre-push hook combines automatic selection with the installed baseline and custom rules. Require network authorization for registry rules and secret verification. Test repeatable findings against positive and negative fixtures.
- **TruffleHog `--only-verified`** — secret scan (`ai-agent-security.md`).
- **Gitleaks** — pre-commit secret block (`ai-agent-security.md`).

## Commit hygiene (emoji-mandatory)

- Commitizen uses the pinned `cz-emoji` adapter. The generated `commit` script provides a guided path.
- The message hook checks the prefix and Commitlint parses the conventional header. Manual subjects can include a scope.
- Semantic Release uses `semantic-release-gitmoji` for version selection and notes. Review publishing credentials and destinations separately.

### Pinned versions

- Maintain the exact defaults in `templates/lint-stack/dev-dependencies.json`. Check peer ranges with `npm view` and test installation under strict engine checks.
- Use a compatible TypeScript version for the parser. Confirm the installed configs load against representative JS, TS and CSS before adopting updates.

## lefthook orchestration

- **`pre-commit`** runs mutating tasks in priority order. Inspect `git diff --cached` and preserve partially staged edits before running tasks that restage fixes.
- **`commit-msg`** checks the message with project-local helpers.
- **`pre-push`** runs independent checks concurrently. Review advisory Knip output even when the push succeeds.

See `templates/lint-stack/lefthook.yml`.

## Self-improving rules

- After the checks finish, run `bin/lint-auto-improve.sh` to review eligible logs from the past 30 days.
- Review the proposed IDs locally. Use `commands/improve-lint.md` for optional drafting and validation.
- Add a tested rule to the shared template and cross-link the incident here. Reinstall missing files or review a deliberate replacement.

## Auto-rollout — `bin/install-lint-stack.sh <project>`

- Preview with `--dry-run`. Use `--config-only` for offline setup without Git changes.
- Add missing dependencies using project manager metadata and lockfiles. Keep existing declarations and scripts by default.
- Back up changed originals under `.lint-stack-backup-*`. Inspect failures before retrying. See `commands/install-lint-stack.md` for recovery.

## Codified incidents

- **Use braces beside Unicode glyphs for readability** — `semgrep-custom/bash-set-u-unicode-var.yml`.
- **`printf '- ...'` leading `-` parsed as flag** — `semgrep-custom/bash-printf-leading-dash.yml`.
- **`@megabytelabs/*` deps in package.json** — `semgrep-custom/no-gitlab-megabytelabs-deps.yml`.
- **3+ helpers re-emit identical JSON `meta` boilerplate** — extract `bin/lib/emit-json.sh`; 2 callers = defer, 3 = lib.
- **`# shellcheck <word>` prose in YAML `run:` → actionlint SC1072 false-positive** — reword to `# Note: ShellCheck ...`; `# shellcheck` prefix reserved for `disable=` / `source=` ONLY.
- **Per-pass gate misses cross-gate interactions** — run `bash bin/lint-all.sh` (full sweep) BEFORE commit; never trust per-gate verification alone.
- **`cmd | tail -N && next_cmd` masks exit code** — `tail` returns 0 even when `cmd` exits non-zero. Use `set -o pipefail` OR `${PIPESTATUS[0]}`. NEVER `npm run lint | tail -N && git commit`.
- **Cross-rule consistency drift** — when a new model/version lands in one rule, grep `rules/*.md` AND `[0-9][0-9]-*/**/*.md` AND `agents/*.md` for older mentions same turn and update.
- **Two same-domain claims contradict** — web-verify which is current BEFORE flipping; don't assume longer-standing value is correct.
- **One WebSearch result covers MULTIPLE stale facts** — after verifying one, immediately grep for related-class mentions and apply same-pass.
- **`sed -i` outside Read-tracking layer; next `Edit` fails "file not read"** — always `Read` after any `sed -i`, `awk -i inplace`, or `perl -pi -e` before using `Edit`.
- **Check model capability before replacing names.** Test the intended input and output formats, review the surrounding instruction and check for repeated words after substitutions.
- **Substring substitution collides with numeric-suffix idioms** (e.g., `s/DALL-E/GPT Image 1.5/g` on "DALL-E 2/3") — pre-clean numeric idioms BEFORE general sub; order longest-most-specific FIRST; grep `<new> [0-9]+` must be empty.
- **Local pre-commit stays green while CI fails silently** — run required checks locally before delivery. Follow the [manual-only policy](github-actions-manual-only.md).
- **Filter regex too broad accidentally matches innocent content** — anchor by backticks, section headers, or doc-specific markers; generic patterns over-match.
- **Detector scope-list incomplete** — explicitly enumerate FULL directory set (docs + scripts + workflows + agents + templates). Audit pass-1 of every detector must list every parallel file-type.

## Canonical Semgrep rules — `semgrep-rules/`

Estate Semgrep policy lives in `semgrep-rules/<family>/` (seeded from the `theme-agent-kit` PLAYBOOK §6). Each rule pairs a `.yaml` with `ruleid:`/`ok:` fixtures under `fixtures/`; validate with `bash semgrep-rules/<family>/verify.sh` (`semgrep --test`, CI-safe — missing CLI exits 127, never a masked pass). The `theme-tools/` family ships the three starter checks — `theme-react-unstable-key` (unstable JSX keys), `theme-render-unchecked-input` (unvalidated JSON → render adapter), `theme-bash-masked-check` (masked Bash required-checks) — engine-validated 3/3 (Semgrep 1.165.0), WARNING/advisory.

- **Closeout ritual (end of every run):** turn a real repeatable defect into a focused rule + fixtures here, or record why a regression test fits better. Promote to a blocking `bin/lint-all.sh` gate only after a report-only baseline on representative apps + independent review (per `audit-arc-maturity-ladder.md`). Scope illustrative symbols (e.g. `renderSpec`) to each repo's real boundary first. Never a quota rule; never score an individual.
- See the `adopt-engineering-standards-kit` OpenSpec change + `semgrep-rules/theme-tools/README.md`.

## Pack integrity validator

```bash
node ~/.agentskills/scripts/validate-packs.mjs
```

Asserts: every pack-referenced rule exists, every rule is in ≥1 pack, every NN-skill dir exists. Exit 1 on drift. Run locally or on an approved independent runner.

## See

- `audit-arc-maturity-ladder.md` — 6-step ladder + CI-mirroring short-path doctrine.
- `uniform-json-output.md` — uniform-JSON shape used by `bin/check-<class>.sh` helpers.
- `code-style.md` — TS/Python/Bash baseline.
- `ai-agent-security.md` — Gitleaks/TruffleHog secret-scan tier.
- `prompt-as-training-signal.md` §6 — self-improvement protocol.
- `main-only-branch.md` + `ai-seniority.md` — verify release authority before publishing from `main`.
