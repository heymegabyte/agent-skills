## Decision

Reuse the router's leading YAML parser and the discovery audit's visible-text heuristic. Keep the original three metadata hints advisory, count all candidates in scanned and report a malformed header once. The trigger and discovery consumers can apply their own severity rules.

## Research by section

### bin/audit-rule-metadata.mjs

- Lines 1–14. Naming suffixes are a local suggestion. Do not treat English gerunds as a required field constraint. [Skill specification](https://agentskills.io/specification) [Naming guidance](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices)
- Lines 15–28. Count findings by kind and isolate malformed headers from absent ones. [YAML mapping keys](https://yaml.org/spec/1.2.2/) [PyYAML](https://pyyaml.org/wiki/PyYAMLDocumentation)
- Lines 29–40. Preserve the existing three bracketed tags anywhere in the document as a local heuristic. A complete prioritization process involves more than a tag. [MoSCoW](https://www.agilebusiness.org/dsdm-project-framework/moscow-prioritisation.html) [CommonMark](https://spec.commonmark.org/0.31.2/)
- Lines 41–54. Group adjacent findings in scanner order. Allow buffered reports to drain. [Node standard streams](https://nodejs.org/api/process.html)
- Lines 55–65. Reject unexpected arguments, preserve zero for advisory CI and use exit code 2 for incomplete scans. [Argument parsing](https://nodejs.org/api/util.html) [Node exit behavior](https://nodejs.org/api/process.html)

### bin/lib/audit-catalog.mjs

- Lines 1–13. Load only the adjacent Python router in the trusted bin directory. Keep the requested root as input data. [Module execution](https://docs.python.org/3/library/runpy.html) [Python options](https://docs.python.org/3/using/cmdline.html)
- Lines 14–25. Discover top-level skill directories regardless of numbering. Resolve local files before reading and reject redirects outside the catalog. [Path resolution](https://docs.python.org/3/library/pathlib.html) [Skill layout](https://agentskills.io/specification)
- Lines 26–39. Use the router's typed mapping checks and project only text, lists and boolean indicators. Ignore incidental dates in custom YAML keys. [PyYAML](https://pyyaml.org/wiki/PyYAMLDocumentation) [YAML scalars](https://yaml.org/spec/1.2.2/)
- Lines 40–54. Use one bounded child process. Treat empty, failed and timed-out scans as operational errors. [Child process](https://nodejs.org/api/child_process.html) [Process status](https://nodejs.org/api/process.html)
- Lines 55–73. Skip fenced code and track multiline HTML comments. This limited heuristic handles top-level Markdown. [CommonMark fences](https://spec.commonmark.org/0.31.2/#fenced-code-blocks)
- Lines 74–92. Keep the metadata blockquote boundary while discovery may skip quotes. Test visible letters in Unicode scripts. [CommonMark headings](https://spec.commonmark.org/0.31.2/#atx-headings) [Unicode character classes](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape)

### bin/audit-skill-discoverability.mjs

- Lines 16–18. Import the shared reader and introduction check next to the script. [Node modules](https://nodejs.org/api/url.html)
- Lines 29–55. The router fixture requires the historical index to stay dormant. Accept only its explicit empty sequence and keep summary and invalid-header checks. [YAML sequences](https://yaml.org/spec/1.2.2/) [Changelog purpose](https://keepachangelog.com/en/1.1.0/)
- Lines 127–139. Preserve discovery's default root, JSON output and independent HIGH gate. [Node arguments](https://nodejs.org/api/util.html) [Node process status](https://nodejs.org/api/process.html)

### tests/rule-metadata.test.mjs

- Lines 1–28. Use disposable catalogs and process-level assertions with bounded execution. [Node tests](https://nodejs.org/api/test.html) [Child process](https://nodejs.org/api/child_process.html)
- Lines 29–54. Verify counts, non-numbered directories, comments, block scalars, dates, CRLF and headerless files. [YAML presentation](https://yaml.org/spec/1.2.2/) [Skill layout](https://agentskills.io/specification)
- Lines 55–67. Isolate bad types, duplicate fields and missing delimiters. [YAML mapping](https://yaml.org/spec/1.2.2/)
- Lines 68–82. Exercise visible text, hidden samples and the three local tags. [CommonMark](https://spec.commonmark.org/0.31.2/) [MoSCoW](https://www.agilebusiness.org/dsdm-project-framework/moscow-prioritisation.html)
- Lines 83–98. Read all 3,000 findings through a pipe. Require separate errors for empty input and invalid flags. [Node process exit](https://nodejs.org/api/process.html) [Argument parsing](https://nodejs.org/api/util.html)
- Lines 99–113. Reject blank roots and redirects outside the fixture directory without printing the embedded Python program. [Python paths](https://docs.python.org/3/library/pathlib.html) [Node testing](https://nodejs.org/api/test.html)

### tests/skill-discovery.test.mjs

- Lines 92–105. Exercise the historical exception through both CI exit status and JSON findings with four controls. [Node tests](https://nodejs.org/api/test.html) [YAML collections](https://yaml.org/spec/1.2.2/)

## Verification

- The first five fixture groups failed before implementation. The blank-root control also failed independently.
- The historical fixture reproduced a HIGH false positive before the fix. Nineteen Node tests and two routing tests passed. With updated catalog triggers, discovery reported 31 MEDIUM findings across 247 entries.
- Introduction detection is lexical. It covers ATX headings and visible letters without claiming grammatical or full Markdown validation.
