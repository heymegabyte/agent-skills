**Architect Role:** assigned

## Decision and evidence

Use a small Bash launcher and dependency-free Node implementation. Keep invocation independent of caller location. Count tracked paths once, read edits to claims directly, and report every discrepancy with source context. Split human and JSON output. Formatted text extraction cannot represent the manifest reliably. Revisit the claim patterns when the entry formats change.

## Reviewed sections

- CLI and root resolution, Bash dispatch and status propagation. Consulted the [Bash manual](https://man7.org/linux/man-pages/man1/bash.1.html) and [Node process API](https://nodejs.org/docs/latest-v24.x/api/process.html). Return the child status and let stdout drain.
- Reference docs, agents, categories, rules, commands and templates. Use [Git's NUL-delimited index listing](https://git-scm.com/docs/git-ls-files), [Git pathspec semantics](https://git-scm.com/docs/gitglossary) and [direct subprocess invocation](https://nodejs.org/api/child_process.html) to avoid counting nested files as top-level references or counting newline characters as paths.
- README primary and secondary forms, Claude routing and entry totals. [Repeated capture groups via matchAll](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/matchAll) allow checking each occurrence. Preserve the category-line scope for otherwise ambiguous claims about agents.
- Checklist title and item numbering, category table and rows. Check the repository's explicit flat numbering convention against [CommonMark list markers](https://spec.commonmark.org/0.31.2/#list-items) and its four-column table against [GitHub Flavored Markdown](https://github.github.com/gfm/#tables-extension-). This check targets the existing entry format, not arbitrary Markdown.
- Platform manifest shape, paths and count. [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259), [JSON.parse](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse), [Node path](https://nodejs.org/api/path.html) and [filesystem behavior](https://nodejs.org/docs/latest-v24.x/api/fs.html) support handling whitespace, invalid documents and missing repository paths independently.
- Exit decision, human diagnostics, JSON payload and regression tests. Keep the established counts keys and use [JSON.stringify](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify), [Node test fixtures](https://nodejs.org/docs/latest-v24.x/api/test.html) and [strict assertions](https://nodejs.org/api/assert.html) to exercise the CLI through an isolated repository.
