# Reference review evidence

Reviewed December 12, 2026 against the checkout and the corresponding installed files. The installed blog guide corrected five sibling links. The installed catalog fixed numeric paths, omitted stale counts and used the shared React stack. The source catalog now links each entry directly via its portable alias. The ownership and publication instructions were preserved.

| Scope | Basis and check |
| --- | --- |
| Blog reference lists, routing catalog and skill entry discovery | [Agent Skills specification](https://agentskills.io/specification) covers skill directories, frontmatter and progressive disclosure. [GitHub relative links](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#relative-links) inform sibling navigation. All 23 numbered categories resolve through the expected aliases. |
| Markdown links and code | [CommonMark inline links](https://spec.commonmark.org/0.31.2/#links) and [fenced code blocks](https://spec.commonmark.org/0.31.2/#fenced-code-blocks) inform handling of labels, titles, angle destinations and code samples. |
| Directory aliases, generated entries and relative URLs | [Python pathlib](https://docs.python.org/3/library/pathlib.html#pathlib.Path.rglob) and [URL parsing](https://docs.python.org/3/library/urllib.parse.html#urllib.parse.urlsplit) inform separate alias checks and filename decoding. The local OpenAPI generation marker scopes the length exception. |
| Template checks | The loop manifest declares shared and project-owned files. Resolve shared files in the source directory. The repository map demonstrates adopter ADRs. Other template links remain checked. |

## Results

- Three of four initial fixtures failed against the old validator. The repaired validator found all five blog errors before the guide fixes and exposed four missing generated MCP references resolved by the integration owner.
- Six [Node tests](https://nodejs.org/api/test.html) passed using `node --test tests/validate-skills.test.mjs`. ShellCheck, shfmt, scoped whitespace checks and strict OpenSpec validation passed.
- `bash scripts/validate-skills.sh` passed including the manifest check for 32 instruction targets. The review tree contained 46 portable entries including 24 aliases and 45 physical Markdown files under skills.
- The dependency-free scanner checks local, single-line inline links and images. External URLs, anchors, reference-style links, complex nested Markdown and full YAML semantics remain outside that check. This review covers link integrity and routing, not editorial verification of every linked document.
