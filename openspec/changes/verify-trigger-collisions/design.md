## Decision

The router's catalog and YAML parser own discovery and validation. The collision audit owns the projection from declarations to distinct file sets and the advisory and CI reports. Preserve the existing trim and lowercase contract. Trigger placeholders, partial overlaps and routing priority need separate runtime evidence.

## Research by section

### bin/audit-trigger-collisions.mjs

- Lines 1–12. Discover top-level skills consistently through the shared scanner. The repository adds routing metadata to the usual frontmatter. [Agent Skills](https://agentskills.io/specification) [PyYAML](https://pyyaml.org/wiki/PyYAMLDocumentation)
- Lines 14–20. Reject malformed metadata before printing a partial report. Read only the top-level trigger field. The old pattern consumed the first block item and split quoted flow scalars at commas. [YAML sequences and scalars](https://yaml.org/spec/1.2.2/)
- Lines 21–27. Trim outer whitespace, retain internal spacing and lowercase for exact comparison. Use one unique set of files per key. [Trim](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/trim) [Case conversion](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/toLowerCase) [Map](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map) [Set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set)
- Lines 29–46. Count distinct declarers, then order tied phrases and file paths by code units. Preserve the summary and confidence fields consumed by the dashboard. [Array sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort) [JSON arrays](https://www.rfc-editor.org/rfc/rfc8259.html)
- Lines 48–60. Quote user-written triggers so multiline phrases remain readable. Limit the success message to exact phrase checks. [JSON string escaping](https://www.rfc-editor.org/rfc/rfc8259.html#section-7)
- Lines 62–68. Resolve fixture catalogs independently of the script directory and reject unsupported options. [Node paths](https://nodejs.org/api/path.html) [Argument parsing](https://nodejs.org/api/util.html#utilparseargsconfig)
- Lines 69–75. Use exitCode to let redirected output drain on CI failure. Keep operational diagnostics on stderr. [Node process exit](https://nodejs.org/api/process.html#processexitcode)

### tests/trigger-collisions.test.mjs

- Lines 1–28. Run the public CLI in a temporary catalog with spaces and a hash in its path. Clean up in the test lifecycle. [File URLs](https://nodejs.org/api/url.html) [Temporary directories](https://nodejs.org/api/fs.html) [Test runner](https://nodejs.org/api/test.html)
- Lines 30–56. Compare the complete report from equivalent block, flow and folded forms. Cover unnumbered skills, comments, nested fields, empty metadata and CRLF. [YAML 1.2.2](https://yaml.org/spec/1.2.2/) [Skill structure](https://agentskills.io/specification)
- Lines 58–69. Distinguish repeated values in a single file from shared phrases. Preserve differing internal whitespace. [Set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set) [Trim](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/trim)
- Lines 71–82. Exercise object-like trigger strings and tied counts with deterministic expected order. [Map keys](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map) [Sort comparator](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort)
- Lines 84–93. Reject malformed lists, duplicate keys, broken delimiters and a catalog without files. [YAML mappings](https://yaml.org/spec/1.2.2/) [PyYAML](https://pyyaml.org/wiki/PyYAMLDocumentation)
- Lines 95–103. Distinguish argument failures from a valid empty result. [CLI options](https://nodejs.org/api/util.html#utilparseargsconfig)
- Lines 105–115. Capture output larger than 64 KiB and parse all 2,400 findings. A synchronous parent has its own buffer limit. [Child process](https://nodejs.org/api/child_process.html) [Process exit](https://nodejs.org/api/process.html#processexitcode)

## Verification

- The baseline missed all three single-item declarations in a two-rule and one-skill fixture. All six regression groups now pass.
- A separate index built from the router's discovery output matched every collision and filename in both output modes. At review time, 247 files contained 221 trigger-bearing documents, 1,132 distinct phrases and 111 exact overlaps.
- The previous audit reported 70 overlaps. The corrected totals describe metadata, with no conclusion about usefulness or ambiguity for a particular prompt.
