# Consistent gateway index construction

The old parser treated comments as searchable content and lost flow lists. The summary extractor and heading selector also disagreed about fences. A nested edit could create an entry absent from a full scan.

## Section research

### mcp-servers/skills-gateway-mcp/mcp-server/src/index-builder.ts

- Lines 1–23. Keep the compact searchable record independent of the Markdown body loaded on demand. [skills](https://agentskills.io/specification), [json](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify).
- Lines 24–58. Preserve the serialized entry contract, public kinds and version. The digest changes when indexed content changes. [skills](https://agentskills.io/specification), [hash](https://nodejs.org/docs/latest-v20.x/api/crypto.html), [json](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify).
- Lines 59–69. Retain the local four-byte token estimate. Type metadata as a flat projection. [buffer](https://nodejs.org/api/buffer.html), [state](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 70–103. Parse exact headers with the failsafe schema and reject invalid mappings. Project top-level scalars and flat lists directly, without materializing alias graphs. Bound reuse by header count and length. [yaml](https://yaml.org/spec/1.2.2/), [parser](https://eemeli.org/yaml/), [state](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 104–126. Isolate public mutations and preserve the original body offset, including BOM and CRLF handling. [skills](https://agentskills.io/specification), [yaml](https://yaml.org/spec/1.2.2/), [unicode](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String).
- Lines 127–158. Use the same opening character, minimum fence length and closing rules for headings and summaries. Keep ATX levels one through six. [fence](https://spec.commonmark.org/0.31.2/#fenced-code-blocks), [heading](https://spec.commonmark.org/0.31.2/#atx-headings).
- Lines 159–169. Truncate only after removing a dangling high surrogate. Both description and summary limits use UTF-16 units. [unicode](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String), [regex](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace).
- Lines 170–204. Traverse real directories in order and retain the existing exclusions for generated and hidden content. [node](https://nodejs.org/docs/latest-v20.x/api/fs.html), [path](https://nodejs.org/api/path.html), [sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort).
- Lines 205–253. Parse once per file and derive aliases, normalized searchable terms and headings from the same text. [skills](https://agentskills.io/specification), [path](https://nodejs.org/api/path.html), [heading](https://spec.commonmark.org/0.31.2/#atx-headings).
- Lines 254–285. Discover numbered directories, named packages and fixed catalog trees. [skills](https://agentskills.io/specification), [node](https://nodejs.org/docs/latest-v20.x/api/fs.html).
- Lines 286–313. Prefer canonical packages over nested copies. Use the ordered entry set for both the digest and path map. [sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort), [hash](https://nodejs.org/docs/latest-v20.x/api/crypto.html).
- Lines 314–340. Write a unique same-directory temporary file, close it before rename and remove only a file created by this writer on failure. [node](https://nodejs.org/docs/latest-v20.x/api/fs.html), [rename](https://man7.org/linux/man-pages/man2/rename.2.html), [hash](https://nodejs.org/docs/latest-v20.x/api/crypto.html).
- Lines 341–360. Count UTF-8 bytes and retain the existing truncated digest for local change detection only. [buffer](https://nodejs.org/api/buffer.html), [hash](https://nodejs.org/docs/latest-v20.x/api/crypto.html), [json](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify).
- Lines 361–392. Classify normalized event paths and preserve the public update modes. [path](https://nodejs.org/api/path.html), [watch](https://nodejs.org/api/fs.html#fswatchfilename-options-listener).
- Lines 393–435. Deduplicate notifications and choose full discovery when the nested package precedence rule can apply. Keep ordinary file changes incremental. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set), [watch](https://nodejs.org/api/fs.html#fswatchfilename-options-listener), [node](https://nodejs.org/docs/latest-v20.x/api/fs.html).
- Lines 436–460. Sweep stale paths in affected directories and preserve the old snapshot on a no-op. Recompute ordering and digest on change. [watch](https://nodejs.org/api/fs.html#fswatchfilename-options-listener), [sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort), [hash](https://nodejs.org/docs/latest-v20.x/api/crypto.html).

### mcp-servers/skills-gateway-mcp/mcp-server/src/index-builder.test.ts

- Lines 1–21. Build local fixtures in distinct temporary directories and clean them after each test. [tmp](https://nodejs.org/docs/latest-v20.x/api/os.html), [node](https://nodejs.org/docs/latest-v20.x/api/fs.html), [test](https://nodejs.org/api/test.html).
- Lines 22–42. Check exact multiline parsing, quoting, unchanged body bytes, isolation of cached values and same-length edits. [yaml](https://yaml.org/spec/1.2.2/), [parser](https://eemeli.org/yaml/), [assert](https://nodejs.org/api/assert.html).
- Lines 43–47. Separate duplicate field rejection from ignored alias nodes. [yaml](https://yaml.org/spec/1.2.2/), [parser](https://eemeli.org/yaml/).
- Lines 48–63. Exercise mismatched fences, unclosed blocks, invalid info strings and empty ATX titles. [heading](https://spec.commonmark.org/0.31.2/#atx-headings), [fence](https://spec.commonmark.org/0.31.2/#fenced-code-blocks).
- Lines 64–71. Test supplementary characters at both truncation boundaries. [unicode](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String).
- Lines 72–83. Compare a real watcher input against full canonical discovery and its digest. [watch](https://nodejs.org/api/fs.html#fswatchfilename-options-listener), [hash](https://nodejs.org/docs/latest-v20.x/api/crypto.html).
- Lines 84–98. Use a hard link to observe previous snapshot integrity. Force rename failure and check for leftover files. [node](https://nodejs.org/docs/latest-v20.x/api/fs.html), [rename](https://man7.org/linux/man-pages/man2/rename.2.html), [assert](https://nodejs.org/api/assert.html).

## External boundary

This is a compact YAML projection for discovery. It omits nested structures and aliases. The shared scanner covers top-level fenced examples and ATX headings. Cache replacement uses a local filesystem with rename support and provides no durability guarantee after power loss.
