# Offline profile validation

## Decision

Batch agent reads through the existing profile loader. Keep inline server definitions local to a profile and inspect only their names. Preserve repository expectations for model, tools, fork context and effort separately from Claude's minimal fields. Local server metadata gives no proof of runtime connectivity.

## Section research

### bin/validate-agents.mjs

- Lines 1–8. Run the packaged reader once per CLI invocation. [node](https://nodejs.org/api/child_process.html).
- Lines 9–14. Retain local advisory effort choices for pinned models. Provider model aliases can change. [model](https://code.claude.com/docs/en/model-config).
- Lines 15–21. Load the sibling profile module from the script directory and suppress bytecode writes. [cli](https://docs.python.org/3/using/cmdline.html).
- Lines 22–28. Select local Markdown profiles for the shared loader, skipping the background output guide. [reader](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 29–34. Continue past malformed mappings and duplicate keys with file-specific diagnostics. [yaml](https://yaml.org/spec/1.2.2/).
- Lines 35–42. Project named fields and preserve the difference between absent and invalid turn limits. [profile](https://code.claude.com/docs/en/sub-agents).
- Lines 43–47. Accept comma-separated tool names and nonempty YAML tool lists. [profile](https://code.claude.com/docs/en/sub-agents).
- Lines 48–60. Collect server names from references and inline configurations without exporting their values. [profile](https://code.claude.com/docs/en/sub-agents).
- Lines 61–68. Track warnings and errors separately for exit status. [process](https://nodejs.org/api/process.html).
- Lines 69–75. Limit reader time and output buffer and pass arguments directly. [node](https://nodejs.org/api/child_process.html).
- Lines 76–84. Report a failed reader or an empty inventory as a catalog error. [node](https://nodejs.org/api/child_process.html).
- Lines 85–92. Resolve local settings from the user's home and keep only server names. [home](https://nodejs.org/api/os.html).
- Lines 93–104. Local server settings are optional. A malformed file produces one advisory. [mcp](https://code.claude.com/docs/en/mcp).
- Lines 105–111. Normalize the extended-context suffix before checking effort. [model](https://code.claude.com/docs/en/model-config).
- Lines 112–121. Combine inline names with configured names only for the current profile. [profile](https://code.claude.com/docs/en/sub-agents).
- Lines 122–133. Require exact local names and present prefix collisions only as suggestions. [mcp](https://code.claude.com/docs/en/mcp).
- Lines 134–144. Enforce the repository's additional model and tool requirements alongside name and description. [profile](https://code.claude.com/docs/en/sub-agents).
- Lines 145–155. Apply local primary and fallback advice, retaining the separate fork advisory. [model](https://code.claude.com/docs/en/model-config).
- Lines 156–167. Reject fractional, partial, nonpositive and unsafe turn counts. [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 168–173. Emit a single JSON report with totals consistent with individual findings. [process](https://nodejs.org/api/process.html).
- Lines 174–183. Set exitCode and allow pending writes to finish in either output mode. [process](https://nodejs.org/api/process.html).

### tests/agent-profiles.test.mjs

- Lines 1–15. Use the native test runner and strict assertions. [test](https://nodejs.org/api/test.html).
- Lines 16–22. Keep the Python user base stable when changing HOME for a synthetic profile. [site](https://docs.python.org/3/library/site.html).
- Lines 23–27. Register cleanup with the test context immediately after creating the fixture. [test](https://nodejs.org/api/test.html).
- Lines 28–32. Copy the same reader and validator used by repository checks. [fs](https://nodejs.org/api/fs.html).
- Lines 33–41. Exercise the CLI with isolated local settings and bounded execution. [node](https://nodejs.org/api/child_process.html).
- Lines 42–50. Check the exit code and both count identities on each run. [fmt](https://nodejs.org/api/assert.html).
- Lines 51–63. Exercise a folded scalar, a block sequence, a byte order mark and CRLF through a sibling alias. [yaml](https://yaml.org/spec/1.2.2/).
- Lines 64–78. Include malformed, fractional, boolean, null and unsafe counts alongside invalid YAML. [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 79–86. Distinguish an empty collection and an external link from a sibling alias. [fs](https://nodejs.org/api/fs.html).
- Lines 87–95. Include exact, ambiguous and inline MCP references in one profile. [profile](https://code.claude.com/docs/en/sub-agents).
- Lines 96–101. Verify malformed settings yield an advisory without disclosing input. [fmt](https://nodejs.org/api/assert.html).
- Lines 102–110. Exercise a fallback model with an extended-context suffix. [model](https://code.claude.com/docs/en/model-config).
- Lines 111–123. Require strings for name, description and model and validate every tool entry. [yaml](https://yaml.org/spec/1.2.2/).
- Lines 124–129. Exercise a report larger than a typical small pipe write to check JSON completion. [process](https://nodejs.org/api/process.html).
- Lines 130–136. Verify the actual broker profile against local policy and check its eligibility instruction. [Costs](https://code.claude.com/docs/en/costs).

### agents/resource-broker.md

- Lines 1–8. Match the 30-turn allowance in finops.md. Fork context is a local convention and maxTurns is a documented [subagent field](https://code.claude.com/docs/en/sub-agents).
- Lines 9–13. Record allocation source and verification time to support [usage reconciliation](https://code.claude.com/docs/en/costs).
- Lines 14–15. Keep allowances current against [provider pricing](https://developers.cloudflare.com/workers/platform/pricing/).
- Lines 16–17. Record names only in the registry. [Secret references](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions).
- Lines 18–25. Apply repository spending priorities only to eligible capacity. [Cost management](https://code.claude.com/docs/en/costs).
- Lines 26–29. Replace an expired offer with a current balance and eligibility check. [Cloud sessions](https://code.claude.com/docs/en/claude-code-on-the-web).
- Lines 30–34. Consider cloud execution subject to session requirements and permissions. [Cloud workflow](https://code.claude.com/docs/en/claude-code-on-the-web).
- Lines 35–39. Limit routing to permitted accounts. [Provider terms](https://www.anthropic.com/legal/consumer-terms).
- Lines 40–46. Retain the local word limit for ranked recommendations and changes in [resource costs](https://code.claude.com/docs/en/costs).
- Lines 47–50. Keep a named owner for each independent work unit. [Delegation](https://code.claude.com/docs/en/sub-agents).
- Lines 51–51. Retain the authorization boundary for pushing a tested revision. [Git push](https://git-scm.com/docs/git-push).
- Lines 52–52. Apply local provider routing within parallel capacity. [Subagents](https://code.claude.com/docs/en/sub-agents).
