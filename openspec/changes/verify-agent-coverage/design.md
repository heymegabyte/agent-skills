## Decision

Use one local YAML loader for coverage, resolution and sibling aliases. Count profile filenames because the CLI routes by filename. Keep the eight explicit target checks and identify additional malformed profiles separately. The provider path retains its existing public interface.

## Research by section

### bin/deepseek-routing.sh

- Lines 1–24. Separate profile aliases from DeepSeek model IDs. The existing lookup table uses three supported local aliases. [Agent configuration](https://code.claude.com/docs/en/sub-agents) [DeepSeek completions](https://api-docs.deepseek.com/api/create-chat-completion)
- Lines 25–46. Clarify cache assumptions, defaults and exit codes. A local timestamp records an attempt without proving provider-side reuse. [Context caching](https://api-docs.deepseek.com/guides/kv_cache) [CLI conventions](https://clig.dev/)
- Lines 47–66. Resolve the source root before changing directory, preserve cache path overrides and read usage from the resolved entry point. [Bash](https://man7.org/linux/man-pages/man1/bash.1.html) [XDG paths](https://specifications.freedesktop.org/basedir/latest/)
- Lines 67–87. Load the shared parser with Python bytecode writes disabled. Keep host dependency failures separate from routing drift. [Python CLI](https://docs.python.org/3/using/cmdline.html) [PyYAML](https://pyyaml.org/wiki/PyYAMLDocumentation)
- Lines 88–96. Mirror the six sibling links from the router inventory. The archive omits links. Restrict fallback to absent aliases and count only existing filenames. [npm file selection](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) [Package inventory](https://github.com/npm/npm-packlist)
- Lines 97–119. Reject missing, non-string and unsupported model fields during resolution. Restrict selection to a profile name. [YAML scalars](https://yaml.org/spec/1.2.2/) [Paths](https://docs.python.org/3/library/pathlib.html)
- Lines 120–136. Read each visible profile once. Preserve the target bucket strings and count all entries, including invalid declarations. [Directory globbing](https://docs.python.org/3/library/pathlib.html) [JSON types](https://www.rfc-editor.org/rfc/rfc8259)
- Lines 137–158. Encode JSON with the standard serializer and report invalid extra profiles separately. Human output shows the percentage of profiles. [JSON encoding](https://docs.python.org/3/library/json.html) [CLI output](https://clig.dev/)
- Lines 159–174. Require unambiguous coverage and resolve arguments. Propagate parser failures before emitting any model. [Bash exit status](https://man7.org/linux/man-pages/man1/bash.1.html) [Provider IDs](https://api-docs.deepseek.com/api/create-chat-completion)
- Lines 175–203. Review the local hash, stamp path and expiration logic as a request throttle. No cache mutation was exercised. [SHA-256](https://man7.org/linux/man-pages/man1/sha256sum.1.html) [Cache directories](https://specifications.freedesktop.org/basedir/latest/)
- Lines 204–242. Review warmup argument handling, temporary output and the JSON request shape against the API. [Completion fields](https://api-docs.deepseek.com/api/create-chat-completion) [Temporary files](https://man.openbsd.org/mktemp.1) [curl](https://curl.se/docs/manpage.html)
- Lines 243–278. Distinguish HTTP status, token counts and cache reuse. Only the success stamp is local. [Cache fields](https://api-docs.deepseek.com/guides/kv_cache) [JSON decoding](https://docs.python.org/3/library/json.html)
- Lines 279–306. Require agent and effort values before shifting two arguments. Delegate named model selection to the same tested resolver. [Shell quoting](https://www.shellcheck.net/wiki/SC2086) [OpenCode models](https://opencode.ai/docs/models/)
- Lines 307–335. The wrapper selects effort and can warm a candidate prefix. Variant support and provider reuse remain unverified. [OpenCode CLI](https://opencode.ai/docs/cli/) [Context caching](https://api-docs.deepseek.com/guides/kv_cache)
- Lines 336–351. Preserve existing subcommands and forward arguments as distinct words. [ShellCheck](https://www.shellcheck.net/wiki/SC2086) [Bash](https://man7.org/linux/man-pages/man1/bash.1.html)

### bin/lib/agent_metadata.py

- Lines 1–14. Resolve sibling Markdown aliases and reject redirects outside the profile directory. [Python pathlib](https://docs.python.org/3/library/pathlib.html) [File exceptions](https://docs.python.org/3/library/exceptions.html)
- Lines 15–24. Decode UTF-8 with an optional BOM, read the leading delimited header and exclude body examples. [Frontmatter](https://docs.github.com/en/contributing/writing-for-github-docs/using-yaml-frontmatter) [Text encoding](https://encoding.spec.whatwg.org/)
- Lines 25–32. Reuse the catalog's safe loader and duplicate-key checks while preserving the original agent mapping. [YAML mappings](https://yaml.org/spec/1.2.2/) [PyYAML](https://pyyaml.org/wiki/PyYAMLDocumentation)

### tests/agent-coverage.test.mjs

- Lines 1–36. Isolate synthetic fixtures in disposable directories and run only local modes with a bounded subprocess. [Node tests](https://nodejs.org/api/test.html) [Child processes](https://nodejs.org/api/child_process.html)
- Lines 37–54. Assert exact model IDs and profile counts across quotes, line endings, comments and nested fields. [YAML](https://yaml.org/spec/1.2.2/) [Model IDs](https://api-docs.deepseek.com/api/create-chat-completion)
- Lines 55–65. Verify missing and wrong buckets independently and assert a nonzero drift result. [JSON types](https://www.rfc-editor.org/rfc/rfc8259) [CLI guidance](https://clig.dev/)
- Lines 66–80. Reject malformed, ambiguous and body-only declarations without printing empty model IDs. [PyYAML](https://pyyaml.org/wiki/PyYAMLDocumentation) [Frontmatter](https://docs.github.com/en/contributing/writing-for-github-docs/using-yaml-frontmatter)
- Lines 81–99. Check the optional invalid list, unknown flags and parent path refusal. [JSON output](https://docs.python.org/3/library/json.html) [Paths](https://docs.python.org/3/library/pathlib.html)
- Lines 100–111. Recreate sibling and escaping links without touching the real aliases. [Node filesystem](https://nodejs.org/api/fs.html) [Path resolution](https://docs.python.org/3/library/pathlib.html)
- Lines 112–137. Omit all six aliases, check canonical fallback and reject dangling or incorrect sibling links. [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/) [File links](https://nodejs.org/api/fs.html)

### docs/deepseek-cost.md

- Lines 1–12. Separate local checks from provider-dependent behavior. [OpenCode models](https://opencode.ai/docs/models/) [DeepSeek cache](https://api-docs.deepseek.com/guides/kv_cache)
- Lines 13–27. Replace stale profile counts with the local 47 of 55 snapshot. Document the shared parser and distinguish filenames from traffic. [Agent profiles](https://code.claude.com/docs/en/sub-agents) [Model names](https://api-docs.deepseek.com/api/create-chat-completion)
- Lines 28–35. Retain historical observations with their source and describe prefix reuse as conditional. [Context caching](https://api-docs.deepseek.com/guides/kv_cache)
- Lines 36–41. Explain the boundary between a classifier suggestion and provider variant support. [OpenCode CLI](https://opencode.ai/docs/cli/) [Variants](https://opencode.ai/docs/models/)
- Lines 42–61. Run the fixed workload for four scenarios. Use 0.916 consistently for cached scenarios and distinguish model assumptions from billed results. [Usage fields](https://api-docs.deepseek.com/api/create-chat-completion) [Cache hits](https://api-docs.deepseek.com/guides/kv_cache)
- Lines 62–82. Supply matching offline reproduction commands, scope verification and document what a fresh measurement would require. [Bash](https://man7.org/linux/man-pages/man1/bash.1.html) [Node tests](https://nodejs.org/api/test.html)

## Verification

Six of seven test groups exposed old behavior. The target bucket control passed before and after. The local YAML count of 37 Sonnet, 10 Haiku and 8 Opus entries agrees with the fixed report. The extracted npm package returned 42 Flash entries among 49 profiles, no drift and the Flash ID for test-writer. No provider, account, stamp mutation or remote measurement was exercised.
