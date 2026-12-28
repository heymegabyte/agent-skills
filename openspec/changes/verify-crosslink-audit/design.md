## Decision

Use one dependency-free module to discover catalog entries and extract wiki targets. Keep both consumers offline. Read source text once per file and use the same occurrence stream for counts and failures.

## Research by section

### bin/lib/crosslinks.mjs

- Lines 1–14. Derive the checkout from the module, independent of the caller's working directory. Sort directory entries explicitly. [Node ESM](https://nodejs.org/api/esm.html#importmetadirname) [Directory entries](https://nodejs.org/api/fs.html#class-fsdirent)
- Lines 15–24. Register identifiers and path aliases with deterministic first-match precedence. Never pass the captured target into a filesystem lookup. [Map](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map) [Path normalization](https://nodejs.org/api/path.html#pathnormalizepath)
- Lines 25–36. Walk only real directory entries for rules and commands. Keep forward slashes in reports on every host. [Directory entry types](https://nodejs.org/api/fs.html#class-fsdirent) [Path separators](https://nodejs.org/api/path.html#pathsep)
- Lines 37–48. Preserve root directory and numbered-directory aliases and the direct child Markdown stem index. Scan each numbered SKILL.md entry once. [Agent Skills structure](https://agentskills.io/specification) [Node filesystem](https://nodejs.org/api/fs.html)
- Lines 49–64. Keep skills subdirectories and explicit entry paths discoverable without following symbolic links. Empty discovery is an operational failure. [npm archive exclusions](https://docs.npmjs.com/cli/v11/commands/npm-publish/) [CLI errors](https://clig.dev/#errors)
- Lines 65–71. Resolve the file portion before an anchor or display alias. Preserve the local convention of code-quoted slugs. [Obsidian internal links](https://help.obsidian.md/links) [GitHub section links](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax)
- Lines 72–84. Pair equal backtick run lengths using indexed matches. Unmatched delimiters remain prose. [GFM code spans](https://github.github.com/gfm/#code-spans) [JavaScript matches](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/matchAll)
- Lines 85–112. Keep line numbers through multiline code, ignore escaped openers and suppress HTML comments. Count each visible target including repeated links. [CommonMark escapes](https://spec.commonmark.org/0.31.2/#backslash-escapes) [CommonMark raw HTML](https://spec.commonmark.org/0.31.2/#raw-html)
- Lines 113–145. Match top-level backtick and tilde fences by delimiter, minimum width and trailing whitespace. Handle LF, CRLF and CR. Continue open comments across paragraph boundaries. [Fenced code](https://spec.commonmark.org/0.31.2/#fenced-code-blocks) [Line endings](https://spec.commonmark.org/0.31.2/#characters-and-lines)

### bin/audit-crosslinks.mjs

- Lines 1–10. Keep the existing CLI and distinguish broken links from incomplete audits. [CLI principles](https://clig.dev/) [Node options](https://nodejs.org/api/util.html#utilparseargsconfig)
- Lines 11–28. Preserve the doctor's summary and findings structure. One pass supplies both counts and sorted distinct slugs. [Set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set) [Sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort)
- Lines 29–53. Group human diagnostics once and retain the summary parsed by verify-change-ownership.sh. [Map](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map) [CLI output](https://clig.dev/#output)
- Lines 54–63. Reject unknown flags, return 1 for CI findings and 2 for operational errors, and allow buffered JSON to drain. [Node exit behavior](https://nodejs.org/api/process.html#processexitcode) [Node options](https://nodejs.org/api/util.html#utilparseargsconfig)

### tests/links-audit.test.mjs

- Lines 1–35. Create isolated projects with spaces and a URL fragment character. Invoke the real CLI from another directory and clean up each fixture. [Node test lifecycle](https://nodejs.org/api/test.html) [Child process buffers](https://nodejs.org/api/child_process.html)
- Lines 36–50. Check the complete resolution inventory, including supporting modules and an unresolved skill reference. [Skills layout](https://agentskills.io/specification) [Wiki aliases](https://help.obsidian.md/links)
- Lines 51–59. Exercise mixed fence lengths, accidental closers, unfinished examples and CR numbering. [CommonMark examples](https://spec.commonmark.org/0.31.2/#fenced-code-blocks)
- Lines 60–71. Distinguish whole examples from quoted targets. Keep multiline code, escapes and comments out of findings. [GFM](https://github.github.com/gfm/#code-spans) [Obsidian links](https://help.obsidian.md/links)
- Lines 72–83. Reject symlink, directory and parent traversal matches while retaining legitimate nested documents. [Node file types](https://nodejs.org/api/fs.html#class-fsdirent)
- Lines 84–103. Check invalid requests, empty inventory, advisory success, stable report ordering and duplicate counts. [Node options](https://nodejs.org/api/util.html#utilparseargsconfig) [CLI diagnostics](https://clig.dev/)
- Lines 104–110. Require a complete 6,000-finding JSON pipe and verify the final line. [Node process exit](https://nodejs.org/api/process.html#processexitcode)
- Lines 111–116. Confirm a fence example inside a multiline comment cannot suppress the next real link. [HTML blocks](https://spec.commonmark.org/0.31.2/#html-blocks)

## Verification boundary

- Eight fixture groups pass. The checkout audit reads 280 source files, counts 246 visible targets and reports zero broken links.
- The scanner supports the repository's line-oriented wiki syntax. It does not validate heading anchors, raw URLs or every Markdown container nesting.
- Top-level directory names and skill subdirectories remain valid legacy destinations. The audit only treats real Markdown files as document targets.
