# On-demand technical references

The offline router discovers rules, root skills and portable skill directories. It does not index this directory as a set of routing entries. Load a reference when the selected procedure needs its implementation details.

## What to put here

- Move long examples, option tables, templates and implementation walkthroughs into a separate document.
- Keep requirements, thresholds, provider decisions and mandatory checks in the rule or skill. Readers must be able to decide when to open the reference.
- Use the owning rule's basename where possible. Keep resources needed by a standalone portable skill in its own `references/` directory.

## How to resolve a reference

- Resolve a plain path such as `reference/webhook-receiver-architecture.md` from the active catalog root. A consumer's working directory can be different.
- For a Markdown link, use the path from the referring document. A rule in `rules/` can link to `../reference/feature-flags.md`.
- When delegating, pass the resolved location and the relevant section. Check that the installed distribution includes the file. A source checkout can contain additional material.
- Use wiki links for router entries. Follow the [Agent Skills guidance on file references](https://agentskills.io/specification#file-references) for portable resources.

## Operational guides

- [Fleet review](fleet-sync.md) covers local profile checks and the evidence needed for a fleet change.
- [Prompt hydration](hydration-evidence.md) explains how to assess decision readiness.
- [Portable audits](portable-audit-discipline.md) describes read-only defaults and reproducible reports.
- [MCP outcomes](mcp-error-semantics.md) separates tool failures from protocol errors.
- [Template utilities](template-utility-conventions.md) covers local validation of shared helpers.
- [Requirement ledger](requirement-ledger.md) describes project records and the checks needed to verify linked evidence.
- Gateway operations in `litellm-gateway.md` remain available only from the full source checkout.

## Check local pointers

Run `node bin/check-reference-pointers.mjs --ci` from the source checkout. Use `--root DIR` to check another catalog. Add `--local-only` for installed packages to exclude remote repository URLs.

- The checker scans Markdown under rules and canonical skills, including submodules and portable resources. It counts a public directory alias once.
- Use simple Markdown filenames and percent-encode spaces in link destinations. The check verifies the document. Check headings and external URLs separately.
- A broken pointer returns 1 in CI. An incomplete scan returns 2. Unreferenced documents are advisory because commands, guides and other readers can use them directly.
