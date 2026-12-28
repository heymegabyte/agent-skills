# Audit skill sources consistently

## Why

Two audits check only numbered categories. A third follows directory links across the entire repository. Multi-line descriptions, terminal newlines and unrelated Markdown tables can all produce misleading results.

## What Changes

- Share a source inventory and report file counts, input failures and advisory findings.
- Use the release YAML parser for descriptions and count Unicode characters.
- Check exact line budgets and distinguish prose from examples when evaluating exemptions and discipline guidance.

## Impact

The three local commands keep their existing names, JSON output fields and opt-in CI behavior. Description checks require the release parser's Python and PyYAML environment.
