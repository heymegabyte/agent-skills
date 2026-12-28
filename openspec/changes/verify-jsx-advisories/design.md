## Context

[React list guidance](https://react.dev/learn/rendering-lists) distinguishes identifiers generated at item creation from keys created during rendering. The [style reference](https://react.dev/reference/react-dom/components/style) documents opt-in resource behavior with both href and precedence.

## Decisions

- Target direct random calls in key attributes. Leave stored IDs and unrelated props alone.
- Treat plain inline style expressions as a local review signal. Exclude attributed tags and textual examples.
- Verify matching and exclusions with the [Semgrep test runner](https://semgrep.dev/docs/writing-rules/testing-rules).

## Limitations

Syntax alone cannot establish render frequency, computed styling or whether a resource was hoisted. These checks remain advisory.
