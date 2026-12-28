# Skill advisory evidence

## Decision

- Compare each inventory with the tracked Markdown under actual skill roots and rules. Exclude hidden client projections and dependencies. Preserve distinct files even when two integrations expose the same skill name.
- Keep local guidance separate from format validation. The opening phrase, vocabulary estimate, discipline markers and line budgets are repository preferences. They do not measure actual routing quality.
- A full catalog run stalled with large Markdown on the parser input pipe. Pass relative file arguments to the trusted local parser in the source root and bound its runtime. Assume a stable checkout during the read.
- Test both report modes on real sources. Content advisories remain visible in the default successful output. Input failures fail both modes. Fenced examples are excluded, with no claim of full Markdown parsing.
- Follow up on the 27 description findings, 46 discipline findings and 9 length findings using source ownership and context. Review generated descriptions at the generator and check split references before shortening long documents.

### bin/lib/skill-advisories.mjs

- Lines 1–7. Convert the module URL to a native path including spaces and hash characters. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 8–20. Use typed directory entries and report failed reads. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 21–36. Require a regular entry and avoid walking through symbolic links. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 37–50. Reject invalid UTF-8 instead of counting replacement text. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 51–66. Separate portable directories from symbolic aliases and detect missing rules. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 67–73. Check named root skills alongside numbered sources and include rules only on request. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 74–83. Check relative alias targets against the source inventory without traversing them. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 84–98. Track the fence character and minimum run length while masking examples. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#fenced-code-blocks).
- Lines 99–107. Record advisory counts and input failures separately in structured reports. [nodejs.org](https://nodejs.org/api/process.html).
- Lines 108–115. Avoid clean messages on input failures and allow output to drain before exit. [nodejs.org](https://nodejs.org/api/process.html).

### bin/lib/advisory_descriptions.py

- Lines 1–9. Pass relative paths through the existing release parser. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 10–16. Reuse the shared YAML field and duplicate-key checks. [yaml.org](https://yaml.org/spec/1.2.2/).
- Lines 17–24. Serialize only the description and validation status for each file. [docs.python.org](https://docs.python.org/3/library/json.html).

### bin/check-description-sdo.mjs

- Lines 1–14. Present description advice as a local heuristic. [agentskills.io](https://agentskills.io/skill-creation/best-practices).
- Lines 15–25. Treat workflow wording as a review signal. [agentskills.io](https://agentskills.io/skill-creation/best-practices).
- Lines 26–40. Use a bounded argument-based parser subprocess and fail incomplete projections. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 41–50. Separate malformed metadata from absent or blank text. [agentskills.io](https://agentskills.io/specification).
- Lines 51–54. Count Unicode code points rather than UTF-16 halves. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/Symbol.iterator).
- Lines 55–63. Normalize whitespace for workflow and opening phrase checks. [agentskills.io](https://agentskills.io/skill-creation/best-practices).
- Lines 64–69. Count distinct Unicode terms after the opening phrase. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape).
- Lines 70–72. Retain ordered output and opt-in CI failures. [nodejs.org](https://nodejs.org/api/process.html).

### bin/check-skill-length.mjs

- Lines 1–16. Keep stricter local budgets separate from portable guidance. [agentskills.io](https://agentskills.io/specification).
- Lines 17–23. Include readable support documents beneath source directories. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 24–29. Count physical lines without an extra line for the last terminator. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/split).
- Lines 30–32. Require a standalone exemption comment outside fenced samples. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#html-blocks).
- Lines 33–36. Report the active budgets and use a deterministic tie break. [nodejs.org](https://nodejs.org/api/process.html).

### bin/check-rationalization-table.mjs

- Lines 1–18. Limit the scope to rules and authored entries. [agentskills.io](https://agentskills.io/skill-creation/best-practices).
- Lines 19–34. Keep local discipline phrases advisory. [agentskills.io](https://agentskills.io/skill-creation/best-practices).
- Lines 35–51. Require relevant column names, matching delimiter width and a populated example row. [github.github.com](https://github.github.com/gfm/#tables-extension-).
- Lines 52–60. Look for an actual ordered or unordered item within the red flags section. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#list-items).
- Lines 61–72. Ignore frontmatter and fenced examples before matching markers. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/#fenced-code-blocks).
- Lines 73–86. Distinguish missing lists, missing tables and missing pairs in both output modes. [nodejs.org](https://nodejs.org/api/process.html).

### tests/skill-advisories.test.mjs

- Lines 1–11. Use isolated Node tests and a valid baseline header. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 12–25. Copy the exact command dependencies into disposable directories. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 26–38. Bound subprocesses and verify JSON against exit status. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 39–54. Exercise encoded paths, aliases, nested sources and ignored generated files. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 55–66. Check folded YAML, duplicate fields and exact Unicode boundaries. [yaml.org](https://yaml.org/spec/1.2.2/).
- Lines 67–72. Reject repetitions as distinct terms. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 73–84. Check both budgets, final terminators and literal marker text. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/split).
- Lines 85–100. Separate complete guidance from empty headings, examples and unrelated pipe rows. [github.github.com](https://github.github.com/gfm/#tables-extension-).
- Lines 101–113. Exercise unresolved links and directory cycles without following them. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 114–121. Reject missing rules and invalid bytes. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 122–127. Require a diagnostic for empty source trees. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 128–132. Exercise a large skill body with a bounded command invocation. [nodejs.org](https://nodejs.org/api/child_process.html).
