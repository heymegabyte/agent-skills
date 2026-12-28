# Metadata checks

- Apply the [Agent Skills contract](https://agentskills.io/specification) to shared fields. Keep repository routing extensions. Use the existing ASCII slug convention for cross-client matching.
- Check public aliases explicitly. Check numbered sources without the ordering prefix and generated directories by slug even when npm omits symlinks. Keep the Devin adapter's local folder convention.
- [OpenCode](https://opencode.ai/docs/skills/) and [Claude](https://code.claude.com/docs/en/skills) vary in defaults. Check explicit names and descriptions for [Codex](https://developers.openai.com/codex/skills/) and [Gemini](https://geminicli.com/docs/cli/skills/) discovery before publishing.
- Use [PyYAML SafeLoader](https://pyyaml.org/wiki/PyYAMLDocumentation) with [unique mapping keys](https://yaml.org/spec/1.2.2/). Quote text resembling booleans or dates to avoid ambiguous implicit typing. Require unindented delimiters so block scalars survive.
- Test negative controls, catalog regeneration checks and unpacked npm contents. Validate the installed mirrors separately. No changes to skill selection, permissions or plugin scope.
