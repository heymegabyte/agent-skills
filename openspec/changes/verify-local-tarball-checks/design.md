## Context

The [npm installation guide](https://docs.npmjs.com/cli/v11/commands/npm-install) distinguishes local archives from URL tarballs. The [Semgrep rule syntax](https://semgrep.dev/docs/writing-rules/rule-syntax) supports path filters and PCRE2 expressions.

## Decisions

- Keep generic matching for annotated fixtures. Restrict matches to flat dependency maps in consumer manifests.
- Recognize explicit file references and path forms for local archives. Do not infer the installed version from a filename.
- Treat matches as review candidates. Escaped JSON keys, aliases and nested override maps require separate inspection.

## Verification

Run annotated fixtures offline and compare machine-readable findings on a temporary tree containing real JSON, a lockfile and unrelated documentation.
