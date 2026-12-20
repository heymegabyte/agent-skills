# Theme.Tools Semgrep starter checks (canonical location)

The canonical home for estate Semgrep policy, seeded from `theme-agent-kit` (PLAYBOOK §6). Six WARNING-level checks across five fixture files, each paired with `ruleid:`/`ok:` fixtures and engine-validated (`bash verify.sh` → all pass, Semgrep 1.165.0). No automatic fixes.

## The checks

The first three are the goal's "start with" classes; `theme-json-render-unvalidated-cast`, `theme-transient-prefix-name` + `theme-react-inline-style-drop` are §6-closeout additions (2026-12-20) anchored on real patterns/boundaries in theme.tools.

- **`theme-react-unstable-key`** (`unstable-key.yaml`) — a React `key={Math.random()}` remounts the item every reconciliation. Use a stable identifier. Scope: direct TSX tags; compare with installed React lint rules before promoting to blocking.
- **`theme-render-unchecked-input`** (`render-boundary.yaml`) — raw `renderSpec(JSON.parse(...))` feeds unvalidated JSON into a render adapter. Decode as `unknown` and validate against the current component/action catalog first. `renderSpec` is illustrative — **rename/scope the pattern to each project's real json-render boundary** before scanning app code.
- **`theme-json-render-unvalidated-cast`** (`render-boundary.yaml`, sibling rule) — the real-boundary variant: casting a raw `JSON.parse(...)` straight to the actual `@theme.tools/agent-ui` `JsonRenderNode` type (`JSON.parse(x) as JsonRenderNode` or `const n: JsonRenderNode = JSON.parse(x)`) skips `validateJsonRenderComponentTree(root, catalog, maxDepth)` — the guard that rejects unknown components, executable props (`onX`/`dangerouslySetInnerHTML`), and `javascript:`/`vbscript:`/`data:text/html` URI schemes. Decode as `unknown`, validate, render only when `.valid`. Regex-anchored so the safe `decoded as JsonRenderNode` passed INTO the validator is exempt (the prior AST-FP lesson). **Baseline delta (2026-12-20):** `category: security`, WARNING; report-only scan of the real `@theme.tools/agent-ui` source = 72 files, **0 findings** (clean — the real adapter uses the validator; 0 FP), 2/2 fixtures pass.
- **`theme-bash-masked-check`** (`masked-check.yaml`) — a required check whose non-zero exit is swallowed by `|| true` (or the `|| :` no-op) reports success even when it failed. Propagate the failure or collect the exit status and fail at the end. **Baseline delta (2026-12-20, independent-review finding):** widened from `npm run`-only to cover **bare `npm test`**, **args before `||`** (`pnpm test --silent || true`), **`yarn`/`bun`**, and the **`|| :`** no-op — the common masked forms the prior pattern missed; `category: correctness`, `confidence: MEDIUM`. `|| exit 1` / `|| return 1` correctly do NOT match (they propagate). Report-only scan of the repo's real `bin/` + `hooks/` scripts = **0 findings (0 FP)**; +4 ruleid / +2 ok fixtures, 6/6 harness green.
- **`theme-transient-prefix-name`** (`transient-prefix.yaml`) — a durable `class`/`interface`/`function`/`const`/`type` identifier encoding a build `wave|sprint|phase|batch` + ordinal (e.g. `Wave4PartnerReadiness`, found live in `@theme.tools/ui`). Name it for what it IS (a domain noun). Validated: 3 true-positives on the real file, 0 false-positives on a clean 76-file package. See `rules/naming-no-transient-prefixes.md`.
- **`theme-react-inline-style-drop`** (`react-inline-style-drop.yaml`) — a string-child `<style>{css}</style>`: React 19 treats it as a hoistable resource and DROPS it on the client, shipping the section UNSTYLED with zero console errors (caught only by a screenshot, never build/console/axe). Move the CSS to a linked stylesheet (e.g. `index.css`) or add a `precedence` prop so React 19 hoists it. Uses `pattern-regex` (`<style>\s*\{`), NOT the AST form — the AST `<style>{$CSS}</style>` also matched the *correct* `<style precedence="default">{css}</style>` fix (semgrep ignores extra attrs), a false positive on the remedy; the regex anchors `>` right after `style` so the precedence form is exempt. Validated: 1 true-positive live (`packages/ui/src/field-service/components/AiChat.tsx:66`), 0 FP after the regex fix. No standard ESLint rule catches this. See `rules/god-tier-engineering.md`.

## Run

```bash
bash semgrep-rules/theme-tools/verify.sh          # validate rules vs fixtures (5/5)
# report-only baseline on real targets (fixtures excluded):
semgrep scan --metrics=off --config semgrep-rules/theme-tools /path/to/app/src /path/to/ci-scripts
```

## Closeout ritual (PLAYBOOK §6 — end of every run)

1. Find a real regression / repeated manual correction; search existing checks (prefer an existing ESLint/Stylelint/ShellCheck/tsc rule when it already handles it).
2. New check → minimal failing `ruleid:` + nearby valid `ok:` (incl. an exemption boundary) in a `.yaml` + fixture here.
3. Start as WARNING; promote to blocking only after independent review + a report-only baseline on representative apps; require dry-run diffs before any autofix.
4. When semantics need runtime behavior / type resolution / product intent, add a regression test instead and record why no rule was added. Never add a low-value rule to fill a quota. Never score an individual.

Fixtures live in `fixtures/` and are excluded from real scans. See `rules/lint-doctrine.md` and the `adopt-engineering-standards-kit` OpenSpec change. Upstream syntax: https://semgrep.dev/docs/writing-rules/rule-syntax
