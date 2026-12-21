## Context

Bash associates an OR list with its operands. Text after a comment or in another command cannot be attributed to the first command by line position.

## Decisions

- Use Semgrep Bash patterns for direct OR lists and constrain manager and script operands.
- Retain both existing success fallbacks and the existing manager and script set.
- Keep this local and syntactic. No inference about wrappers, aliases, pipelines, required status or dynamic script names.

## Verification

Run Semgrep tests against the annotated examples and inspect actual finding lines. Check Bash syntax without invoking package scripts.
