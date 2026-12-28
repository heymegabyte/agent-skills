## Context and decision

The router enumerates all direct skill directories. The old audit missed four and parsed quoted commas as separators.
Use a single Python 3 process with the router's existing PyYAML dependency. A second YAML implementation would require duplicate validation.
The audit remains offline. The title check is a heuristic for ATX headings, with limited support for nested Markdown.

## Research and coverage

### bin/audit-skill-discoverability.mjs

- Lines 1–15. Distinguish local trigger policy from the [portable skill format](https://agentskills.io/specification).
- Lines 16–22. Resolve the installed script using [fileURLToPath](https://nodejs.org/api/url.html#urlfileurltopathurl-options).
- Lines 23–30. [runpy](https://docs.python.org/3/library/runpy.html) executes module code, so only load the adjacent router.
- Lines 31–37. Sort [directory entries](https://docs.python.org/3/library/pathlib.html#pathlib.Path.iterdir) and read explicit UTF-8.
- Lines 38–45. Reuse the [PyYAML loader](https://pyyaml.org/wiki/PyYAMLDocumentation) with router checks for [YAML mappings](https://yaml.org/spec/1.2.2/).
- Lines 46–50. Project only consumed fields to [JSON](https://docs.python.org/3/library/json.html) to avoid custom YAML values.
- Lines 51–65. Track matching [fence characters and lengths](https://spec.commonmark.org/0.31.2/#fenced-code-blocks).
- Lines 66–76. Exclude hidden [HTML comments](https://spec.commonmark.org/0.31.2/#html-blocks) while retaining adjacent text.
- Lines 77–87. Bound introductions by [headings](https://spec.commonmark.org/0.31.2/#atx-headings) and accept [Unicode letters](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape).
- Lines 88–96. Compare skill directory or rule [basename](https://nodejs.org/api/path.html#pathbasenamepath-suffix) against short echoes.
- Lines 97–122. [Set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set) counts each trimmed, lowercased phrase once.
- Lines 123–170. Preserve grouped [stdout](https://nodejs.org/api/process.html#processstdout) output with a separate invalid metadata label.
- Lines 171–191. Retain the aggregate consumer's counts and finding array in one [JSON document](https://docs.python.org/3/library/json.html).
- Lines 192–201. [parseArgs](https://nodejs.org/api/util.html#utilparseargsconfig) rejects typos. Keep arguments separate with [execFileSync](https://nodejs.org/api/child_process.html).
- Lines 202–210. Use [exitCode](https://nodejs.org/api/process.html#processexitcode) so CI output drains before shutdown.

### tests/skill-discovery.test.mjs

- Lines 1–10. Run the actual CLI using the [Node test runner](https://nodejs.org/api/test.html).
- Lines 11–18. Isolate files with [temporary directories](https://nodejs.org/api/fs.html#fsmkdtempsyncprefix-options) and test cleanup.
- Lines 19–28. Capture stdout, stderr and status under a [child timeout](https://nodejs.org/api/child_process.html#child_processspawnsynccommand-args-options).
- Lines 29–50. Exercise [quoted YAML flow sequences](https://yaml.org/spec/1.2.2/) and exact counts with [strict assertions](https://nodejs.org/api/assert.html).
- Lines 51–68. Check duplicate keys, missing delimiters and typed values against [mapping semantics](https://yaml.org/spec/1.2.2/#mapping).
- Lines 69–82. Verify [block structure](https://spec.commonmark.org/0.31.2/#blocks-and-inlines) using comments, both fences and Japanese prose.
- Lines 83–91. Require a distinct failure [exit status](https://nodejs.org/api/process.html#processexitcode) for usage and scan failures.

## Verification

The original CLI failed the fixture controls. The revised CLI passed all four tests.
The repository scan reported 247 files and 40 findings including nine missing trigger lists.
The aggregate consumer can keep using the same JSON shape.
