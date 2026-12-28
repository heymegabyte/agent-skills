## Evidence and design

Codex performed independent cross-provider review. The catalog has 55 paths including six symlinks. Keep the aliases to avoid duplicating roles. The local portable catalog is skills/*/SKILL.md. [Agent Skills names](https://agentskills.io/specification) match those directories. [Claude subagents](https://code.claude.com/docs/en/sub-agents) preload by name, skip missing entries, and parse tool lists separately from instructions. [Plugin skill names](https://code.claude.com/docs/en/skills) can have a namespace, so check the active installation. Native [Codex](https://developers.openai.com/codex/subagents/), [OpenCode](https://opencode.ai/docs/agents/) and [Gemini](https://geminicli.com/docs/core/subagents/) profiles require their own formats and permissions. Preserve local aliases and models.

Use the host's [permission policy](https://code.claude.com/docs/en/permission-modes). A role description cannot grant extra permissions. Keep read-only constraints explicit even when the host adds tools through memory. Preserve the restrictions on payments, user data and release approval.

## Targeted role checks

- Compare accessibility requirements with [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [WAI evaluation](https://www.w3.org/WAI/test-evaluate/). Separate automated findings from manual verification.
- Check SEO routing against the installed publishing and content skills. [Google Search](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) has no preferred word count and [AI features](https://developers.google.com/search/docs/appearance/ai-features) require no special markup.
- Check migrations against [Cloudflare D1](https://developers.cloudflare.com/d1/sql-api/foreign-keys/), its [migration workflow](https://developers.cloudflare.com/d1/cli-commands/), [SQLite keys](https://www.sqlite.org/lang_createtable.html) and [table changes](https://www.sqlite.org/lang_altertable.html).
- Test with [Python subtests](https://docs.python.org/3/library/unittest.html) and [safe YAML parsing](https://pyyaml.org/wiki/PyYAMLDocumentation) per file.
