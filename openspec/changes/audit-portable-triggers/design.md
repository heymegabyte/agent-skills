## Context

Only the trigger report needs the entire routing population. Three other reports have a documented top-level scope.

## Decisions

- Resolve the supplied root in the isolated Python child and use the installed router beside the audit script. Never import a router from a fixture.
- Reuse portable discovery so aliases count once and malformed links fail. Check containment before reading Markdown.
- Keep shared phrases visible. A shared declaration alone cannot establish a bad routing decision.

## Verification

Compare the complete set of phrase and path pairs with an independent index built from router discovery. Exercise a portable-only catalog, aliases, invalid metadata and ignored folders.
