## Decisions

- Declare the rating basis alongside each producer. Keep the skipped row label so failures remain attributable.
- Use confidence for exact matches and heuristic findings, severity for skill authoring, review for ungraded candidates and budget for token overruns.
- Preserve aggregate counts for compatibility. Include a visible warning that ratings use mixed scales.
- [Skill selection](https://developers.openai.com/codex/skills/) depends on descriptions and client behavior. Shared phrases warrant evaluation with real prompts.

## Verification

Check each producer with a fixture, include malformed and missing reports, and inspect both dashboard formats against the actual catalog.
