## Decisions

- Separate portable metadata from the numbered source directories and generator discovery list in `bin/lib/skill-catalog.mjs`.
- Treat runtime capabilities as client-specific. Check authority before persisting lessons or executing helpers.
- Test examples against the repository parser, verify local commands and check both checkout and package link resolution.
