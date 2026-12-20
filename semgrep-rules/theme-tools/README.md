# Theme.Tools Semgrep starter checks (canonical location)

The canonical home for estate Semgrep policy, seeded from `theme-agent-kit` (PLAYBOOK §6). Three WARNING-level checks, each paired with `ruleid:`/`ok:` fixtures and engine-validated (`bash verify.sh` → 3/3, Semgrep 1.165.0). No automatic fixes.

## The three checks (the goal's "start with" classes)

- **`theme-react-unstable-key`** (`unstable-key.yaml`) — a React `key={Math.random()}` remounts the item every reconciliation. Use a stable identifier. Scope: direct TSX tags; compare with installed React lint rules before promoting to blocking.
- **`theme-render-unchecked-input`** (`render-boundary.yaml`) — raw `renderSpec(JSON.parse(...))` feeds unvalidated JSON into a render adapter. Decode as `unknown` and validate against the current component/action catalog first. `renderSpec` is illustrative — **rename/scope the pattern to each project's real json-render boundary** before scanning app code.
- **`theme-bash-masked-check`** (`masked-check.yaml`) — `pnpm lint || true` (and npm/pnpm lint/test/typecheck variants) reports success even when the required check failed. Propagate the failure or collect the exit status and fail at the end.

## Run

```bash
bash semgrep-rules/theme-tools/verify.sh          # validate rules vs fixtures (3/3)
# report-only baseline on real targets (fixtures excluded):
semgrep scan --metrics=off --config semgrep-rules/theme-tools /path/to/app/src /path/to/ci-scripts
```

## Closeout ritual (PLAYBOOK §6 — end of every run)

1. Find a real regression / repeated manual correction; search existing checks (prefer an existing ESLint/Stylelint/ShellCheck/tsc rule when it already handles it).
2. New check → minimal failing `ruleid:` + nearby valid `ok:` (incl. an exemption boundary) in a `.yaml` + fixture here.
3. Start as WARNING; promote to blocking only after independent review + a report-only baseline on representative apps; require dry-run diffs before any autofix.
4. When semantics need runtime behavior / type resolution / product intent, add a regression test instead and record why no rule was added. Never add a low-value rule to fill a quota. Never score an individual.

Fixtures live in `fixtures/` and are excluded from real scans. See `rules/lint-doctrine.md` and the `adopt-engineering-standards-kit` OpenSpec change. Upstream syntax: https://semgrep.dev/docs/writing-rules/rule-syntax
