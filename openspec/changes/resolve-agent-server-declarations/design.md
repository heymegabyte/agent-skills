## Inventory boundaries

Read the same leading YAML as the validator using Python 3 and PyYAML. Compare declarations only with top-level user registrations. Project configuration, plugin restrictions, live connectivity and actual permission require independent checks. Missing references now exit 1 in both output modes.

### bin/agent-mcp-map.mjs

- Lines 1–20. Treat absent user configuration as empty and reject malformed mappings. [code.claude.com](https://code.claude.com/docs/en/mcp).
- Lines 21–35. Read tool declarations and named or inline servers without printing settings. [code.claude.com](https://code.claude.com/docs/en/sub-agents).
- Lines 36–50. Keep wildcard declarations distinct and prefer exact matches over prefix hints. [code.claude.com](https://code.claude.com/docs/en/permissions).
- Lines 51–69. Bound the shared reader and sanitize terminal output. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 70–76. Allow output to drain on errors without exposing raw parser diagnostics. [nodejs.org](https://nodejs.org/api/process.html#processexitcode).

### bin/lib/agent_metadata.py

- Lines 1–34. Read the first mapping with duplicate-key checks and confine aliases to sibling profiles. [pyyaml.org](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 35–69. Select profiles and project only fields used by local checks. [code.claude.com](https://code.claude.com/docs/en/sub-agents).
- Lines 70–87. Keep block tools, server references and names of inline definitions separate. [code.claude.com](https://code.claude.com/docs/en/sub-agents).

### bin/validate-agents.mjs

- Lines 23–37. Invoke the shared profile reader with a timeout and output ceiling. [Node](https://nodejs.org/api/child_process.html).

### tests/agent-profiles.test.mjs

- Lines 138–166. Cover block YAML, inline privacy, wildcards, exact names, invalid settings and consistent exit codes. [Claude Code](https://code.claude.com/docs/en/sub-agents).
