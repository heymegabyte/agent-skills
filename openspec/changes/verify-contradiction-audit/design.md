# Design

This local heuristic ranks candidates for human review. It does not parse all Markdown or infer intent across clauses. Match terms within 90 characters of the directive on both sides to avoid unrelated text in long paragraphs.

### bin/audit-contradictions.mjs

- Lines 1–8. Use a decoded module directory for rule discovery and exclude historical records. [module](https://nodejs.org/api/esm.html#importmetadirname) [files](https://nodejs.org/api/fs.html)
- Lines 9–30. Use discrete vendor groups and deduplicated stop words. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set) [lexical](https://unicode.org/reports/tr29/)
- Lines 31–40. Keep negative phrases ahead of overlapping positive verbs. Preferences remain signals for review. [standard](https://www.rfc-editor.org/rfc/rfc2119.html) [strength](https://www.rfc-editor.org/rfc/rfc8174.html)
- Lines 41–55. Mask inline code and avoid assigning a single polarity to competing actions. [regex](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape) [standard](https://www.rfc-editor.org/rfc/rfc2119.html)
- Lines 56–77. Preserve identifiers and test proximity at token positions. Ignore ambiguous vendor groups. [term](https://www.elastic.co/docs/reference/text-analysis/analysis-standard-tokenizer) [jsmap](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map)
- Lines 78–111. Decode strictly and skip metadata, fences and comments without renumbering lines. [encoding](https://encoding.spec.whatwg.org/) [yaml](https://jekyllrb.com/docs/front-matter/) [md](https://spec.commonmark.org/0.31.2/#fenced-code-blocks) [html](https://spec.commonmark.org/0.31.2/#html-blocks)
- Lines 112–134. Require shared subjects or competing positive vendors. Only sufficiently specific pairs receive HIGH. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set) [term](https://www.elastic.co/docs/reference/text-analysis/analysis-standard-tokenizer)
- Lines 135–161. Index previous files by nearby words and vendor groups. Deduplicate and rank by confidence and overlap. [index](https://www.elastic.co/docs/solutions/search/full-text/how-full-text-works) [sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort)
- Lines 162–188. Accept JSON and CI flags, report actual confidence and let output drain before exit. [util](https://nodejs.org/api/util.html#utilparseargsconfig) [json](https://www.rfc-editor.org/rfc/rfc8259.html) [process](https://nodejs.org/api/process.html#processexitcode)

### tests/contradiction-audit.test.mjs

- Lines 1–20. Isolate each subprocess in a path containing spaces and URL punctuation. Register cleanup immediately. [test](https://nodejs.org/api/test.html) [child](https://nodejs.org/api/child_process.html) [path](https://nodejs.org/api/url.html#urlfileurltopathurl-options)
- Lines 21–28. Check successful completion, JSON integrity and candidate counts. [json](https://www.rfc-editor.org/rfc/rfc8259.html) [tests](https://nodejs.org/api/assert.html)
- Lines 29–46. Assert exact physical lines and repeatable findings around Markdown examples. [md](https://spec.commonmark.org/0.31.2/#fenced-code-blocks) [yaml](https://jekyllrb.com/docs/front-matter/) [html](https://spec.commonmark.org/0.31.2/#html-blocks)
- Lines 47–62. Check alternative selection, subject uniqueness, negation and file separation. [standard](https://www.rfc-editor.org/rfc/rfc2119.html) [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set)
- Lines 63–70. Exercise large piped reports. [streams](https://nodejs.org/api/stream.html) [process](https://nodejs.org/api/process.html#processexitcode)
- Lines 71–78. Reject unavailable or undecodable input. [encoding](https://encoding.spec.whatwg.org/) [files](https://nodejs.org/api/fs.html)
