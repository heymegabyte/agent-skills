# Compare rule growth in one snapshot

A per-file Git read masked operational failures. The replacement reads the tree and requests the corresponding objects as a batch, so comparisons use one revision.

## Section research

### bin/check-compression-regression.mjs

- Lines 1–22. Keep the report and CI modes distinct. [process](https://nodejs.org/docs/latest-v24.x/api/process.html), [head](https://git-scm.com/docs/gitrevisions).
- Lines 23–28. Count physical lines including CR, CRLF and an unterminated final line. [lines](https://spec.commonmark.org/0.31.2/#characters-and-lines).
- Lines 29–43. Accept explicit directives outside top-level code fences. Require a matching closing fence and a complete heading. [heading](https://spec.commonmark.org/0.31.2/#atx-headings), [fences](https://spec.commonmark.org/0.31.2/#fenced-code-blocks).
- Lines 44–61. Read NUL-delimited paths relative to the repository root from one HEAD snapshot. [repo](https://git-scm.com/docs/git-rev-parse), [tree](https://git-scm.com/docs/git-ls-tree), [head](https://git-scm.com/docs/gitrevisions).
- Lines 62–78. Request Git objects in one batch and consume byte lengths before decoding. A timeout or 64 MiB limit must signal an incomplete scan. [blob](https://git-scm.com/docs/git-cat-file), [bytes](https://nodejs.org/docs/latest-v24.x/api/buffer.html), [child](https://nodejs.org/api/child_process.html).
- Lines 79–111. Read only regular rules and surface directory and baseline failures. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [git](https://git-scm.com/docs/git).
- Lines 112–134. Compare exact changes before rounding displayed percentages. Exclude new files and zero denominators. [round](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/round), [lines](https://spec.commonmark.org/0.31.2/#characters-and-lines).
- Lines 135–184. Report partial failures without a misleading success message and preserve the JSON envelope. [process](https://nodejs.org/docs/latest-v24.x/api/process.html).
- Lines 185–201. Set the exit code without truncating pending output. [process](https://nodejs.org/docs/latest-v24.x/api/process.html).

### tests/compression-regression.test.mjs

- Lines 1–33. Use a temporary Git repository, local identity and automatic teardown. [temp](https://git-scm.com/docs/git-init), [git](https://git-scm.com/docs/git), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 34–60. Prove strict comparison, mixed line endings, large objects and unusual paths. [tree](https://git-scm.com/docs/git-ls-tree), [lines](https://spec.commonmark.org/0.31.2/#characters-and-lines), [child](https://nodejs.org/api/child_process.html).
- Lines 61–78. Exercise examples in code blocks and prose alongside genuine exceptions. [heading](https://spec.commonmark.org/0.31.2/#atx-headings), [fences](https://spec.commonmark.org/0.31.2/#fenced-code-blocks).
- Lines 79–97. Distinguish an unborn branch, missing rules and nonregular files from new rules. [head](https://git-scm.com/docs/gitrevisions), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).

### bin/check-package-closure.mjs

- Lines 91–95. Check the four scripts in the package byte for byte. [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack), [bytes](https://nodejs.org/docs/latest-v24.x/api/buffer.html).

### package.json

- Lines 61–61. Run the four new suites with the catalog. [test](https://nodejs.org/docs/latest-v24.x/api/test.html).

## External boundary

The directive matcher handles top-level headings, HTML markers and backtick or tilde fences. It does not parse arbitrary nested Markdown. This gate compares current files to HEAD in a local checkout.
