## Decision

Keep this standalone Node tool dependency-free. Its existing budgets count all non-fenced lines, including metadata, comments and blank lines. Keep these counted so rule owners retain their current limits. Apply language checks only to prose. Suppression comments never exempt an entire file from size checks.

## Research by section

### bin/audit-instruction-files.mjs

- Lines 1–14. Separate operational failures, advisory reports and policy failures. Document the supported Markdown subset. [CLI guidelines](https://clig.dev/) [Node process exit](https://nodejs.org/docs/latest-v24.x/api/process.html) [CommonMark](https://spec.commonmark.org/0.31.2/)
- Lines 15–23. Resolve the rules directory relative to the actual module. The 200 and 500 line thresholds are repository policy. [Node modules](https://nodejs.org/api/esm.html) [Node paths](https://nodejs.org/api/path.html)
- Lines 24–40. Match complete words and tolerate horizontal spacing. Respect letters and combining marks. Treat hedge hits as editorial suggestions because EARS also depends on clause structure. [Unicode properties](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape) [Word boundaries](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Word_boundary_assertion) [Google word list](https://developers.google.com/style/word-list) [EARS syntax](https://alistairmavin.com/ears/)
- Lines 41–48. Use directory entries to select regular Markdown files and emit portable paths. Keep exclusion decisions local to the tree. [Node file system](https://nodejs.org/docs/latest-v24.x/api/fs.html) [Node paths](https://nodejs.org/api/path.html)
- Lines 49–55. Recognize CR, LF and CRLF. Remove only the synthetic split element after a final terminator. [CommonMark](https://spec.commonmark.org/0.31.2/#characters-and-lines) [GitHub Markdown](https://github.github.com/gfm/#characters-and-lines)
- Lines 56–68. Pair equivalent backtick runs so shorter internal runs can occur in a code example. [CommonMark](https://spec.commonmark.org/0.31.2/#code-spans) [GitHub Markdown](https://github.github.com/gfm/#code-spans)
- Lines 69–100. Allow multiple comment directives, retain multiline comment state and shield literal examples. Use a replacement character to keep code from joining two unrelated words. [CommonMark](https://spec.commonmark.org/0.31.2/#raw-html) [CommonMark](https://spec.commonmark.org/0.31.2/#backslash-escapes) [Unicode specials](https://www.unicode.org/charts/PDF/UFFF0.pdf)
- Lines 101–110. Identify paired front matter at the beginning of the file and leave incomplete front matter visible. [YAML front matter](https://jekyllrb.com/docs/front-matter/) [CommonMark](https://spec.commonmark.org/0.31.2/#thematic-breaks)
- Lines 111–125. Preserve marker type, minimum run length, indentation and closing whitespace rules. Treat an unclosed fence as code through the last line. [CommonMark](https://spec.commonmark.org/0.31.2/#fenced-code-blocks) [GitHub Markdown](https://github.github.com/gfm/#fenced-code-blocks)
- Lines 126–139. Retain one finding per kind per source line and the original excerpt. Phrase priority stays stable even when several cues occur together. [Google word list](https://developers.google.com/style/word-list) [EARS syntax](https://alistairmavin.com/ears/) [Unicode properties](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape)
- Lines 140–145. Count physical source lines separately from the rough token estimate. Four UTF-16 units per token is a compatibility heuristic with language-dependent error. [OpenAI token estimates](https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them) [CommonMark](https://spec.commonmark.org/0.31.2/#characters-and-lines)
- Lines 146–159. Keep file-level line counts and estimated token totals visible for budget violations. [Node console](https://nodejs.org/api/console.html) [OpenAI token estimates](https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them)
- Lines 160–189. Preserve grouped snippets and the original source line for each suggestion or blocking phrase. [CLI guidelines](https://clig.dev/) [Node console](https://nodejs.org/api/console.html)
- Lines 190–197. Report high and medium findings separately and label the actual CI behavior. [CLI guidelines](https://clig.dev/) [Node process exit](https://nodejs.org/docs/latest-v24.x/api/process.html)
- Lines 198–216. Parse supported flags strictly and count excluded files independently. Ensure the audit reads at least one eligible file. [Node command parsing](https://nodejs.org/api/util.html) [Node file system](https://nodejs.org/docs/latest-v24.x/api/fs.html) [Node paths](https://nodejs.org/api/path.html)
- Lines 217–227. Use a natural process exit after writing JSON and surface operational errors on stderr. [Node process exit](https://nodejs.org/docs/latest-v24.x/api/process.html) [Node console](https://nodejs.org/api/console.html) [CLI guidelines](https://clig.dev/)

### tests/instruction-prose.test.mjs

- Lines 1–37. Run copied CLIs in temporary checkouts under arbitrary working directories. Bound time and captured output. [Node test runner](https://nodejs.org/docs/latest-v24.x/api/test.html) [Node file system](https://nodejs.org/docs/latest-v24.x/api/fs.html) [Node child processes](https://nodejs.org/api/child_process.html)
- Lines 38–48. Check archived ancestors, nested exclusions, missing content, symlinks and stable relative paths. [Node file system](https://nodejs.org/docs/latest-v24.x/api/fs.html) [Node paths](https://nodejs.org/api/path.html) [Node assertions](https://nodejs.org/api/assert.html)
- Lines 49–61. Test lower and upper edges with multiple line separators and a final unterminated line. [CommonMark](https://spec.commonmark.org/0.31.2/#characters-and-lines) [OpenAI token estimates](https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them) [Node assertions](https://nodejs.org/api/assert.html)
- Lines 62–73. Exercise both fence characters, a short closer, invalid trailing text, complete and incomplete metadata and EOF. [CommonMark](https://spec.commonmark.org/0.31.2/#fenced-code-blocks) [YAML front matter](https://jekyllrb.com/docs/front-matter/)
- Lines 74–92. Verify per-line directives in isolation, together, inside code and across multiline comments. [CommonMark](https://spec.commonmark.org/0.31.2/#raw-html) [CommonMark](https://spec.commonmark.org/0.31.2/#code-spans)
- Lines 93–109. Cover Unicode adjacency, varying whitespace and run lengths, unmatched delimiters and interrupted phrases. [Word boundaries](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Word_boundary_assertion) [Unicode properties](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape) [GitHub Markdown](https://github.github.com/gfm/#code-spans)
- Lines 110–122. Read the final item in a large piped CI report and verify human-readable advisory output. [Node process exit](https://nodejs.org/docs/latest-v24.x/api/process.html) [Node child processes](https://nodejs.org/api/child_process.html) [Node console](https://nodejs.org/api/console.html)
- Lines 123–130. Reject flag typos and a missing audit population. Check stdout and stderr separately. [Node command parsing](https://nodejs.org/api/util.html) [CLI guidelines](https://clig.dev/) [Node child processes](https://nodejs.org/api/child_process.html)
- Lines 131–142. Isolate the two blocking causes and a missing directory. Confirm the line count also reaches the human report. [Node file system](https://nodejs.org/docs/latest-v24.x/api/fs.html) [Node test runner](https://nodejs.org/docs/latest-v24.x/api/test.html) [Node assertions](https://nodejs.org/api/assert.html)

## Verification and limits

- The original seven fixture groups failed before the change. An additional control verified independent filler and budget statuses. All eight pass, including 6,000 piped findings.
- The local scan read 219 eligible files at the original checkout. It found four budget overruns, one quoted filler example and 81 advisory lines.
- This line-oriented check covers top-level fences and single-line code spans. Nested Markdown containers, multiline code spans and full YAML validation remain outside its contract.
- The dashboard does not aggregate this standalone report. No dashboard or rule changes are required to run the audit.
