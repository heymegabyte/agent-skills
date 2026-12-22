# Theme.Tools Semgrep checks

Seven local warnings cover six fixture files. They have no automatic fixes. Treat each finding as a review prompt.

## Check boundaries

- **theme-react-unstable-key** flags direct `Math.random()` or `crypto.randomUUID()` expressions in a JSX key. [Stable keys](https://react.dev/learn/rendering-lists#rules-of-keys) preserve item identity.
- **theme-react-inline-style-drop** asks for a hydration check on attribute-free `<style>{css}</style>`. The legacy ID does not imply React discarded the stylesheet. [React documents](https://react.dev/reference/react-dom/components/style) when ordering and deduplication apply.
- **theme-render-unchecked-input** flags direct `renderSpec(JSON.parse(...))` calls. Adapt this illustrative name to the actual render adapter.
- **theme-json-render-unvalidated-cast** flags a direct parse asserted as `JsonRenderNode` or assigned to a variable annotated with that type. [Type assertions](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#type-assertions) do no runtime checking. Decode as unknown, validate against the allowed catalog and render only a valid tree. Neither rule follows aliases or proves validation.
- **theme-transient-prefix-name** looks for build ordinals in class, function, interface, type and initialized variable names. It recognizes names like `Wave4Routes`, `runSprint9` and `BATCH_12`. Enum detection uses a line-start expression and can match declarations in multiline examples. Confirm intent against the [naming policy](../../rules/naming-no-transient-prefixes.md).
- **theme-bash-masked-check** flags direct npm, pnpm, Yarn and Bun lint, test or typecheck commands followed by `|| true` or `|| :`. Preserve required failures. Review dynamic script names and pipelines separately.
- **theme-tools-stale-tarball-pin** flags local `.tar`, `.tar.gz` and `.tgz` references under both package scopes in flat dependency, development, optional and peer maps. Check published versions before migration. The rule cannot establish freshness, decode escaped keys or inspect nested overrides.

## Verify locally

Run from the repository root with Bash, Python 3 and Semgrep. The reference engine for these fixtures is 1.165.0.

```bash
bash semgrep-rules/theme-tools/verify.sh
```

The runner checks each config against one fixture. It requires a successful exit and a JSON report for every rule. Both expected and reported line numbers must match the positive annotations exactly. Exit 127 indicates a missing CLI. Other nonzero results require investigation. Inspect parse errors and skipped targets before interpreting an empty report.

For an advisory scan, specify the consumer checkout as the target so the kit's own examples stay outside it.

```bash
semgrep scan --metrics=off --config semgrep-rules/theme-tools /path/to/consumer
```

## Maintain the checks

1. Reproduce a recurring mistake and check existing compiler, ESLint, Stylelint or ShellCheck coverage.
2. Add a YAML file with plain `- id: name` entries and one matching `fixtures/name.ext` file using the YAML basename.
3. For each ID, put a [ruleid and an ok annotation](https://semgrep.dev/docs/writing-rules/testing-rules) immediately above the relevant examples. Include nearby valid syntax.
4. Require independent review and a representative baseline before blocking builds. Inspect proposed fixes as diffs first. Never score individuals.
5. Use runtime tests for behavior that depends on types, rendering or product intent. See the [lint doctrine](../../rules/lint-doctrine.md).
