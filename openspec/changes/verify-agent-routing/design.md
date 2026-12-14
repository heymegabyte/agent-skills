# Agent routing integrity

## Decision

Reuse the same profile reader and model version grammar as the fallback checker. Keep the three tiers a local policy. Unsupported model choices need a policy update before the gate can certify them. Parse the repository heading and list convention, ignoring fenced examples. Preserve filename aliases and the existing JSON metadata, tier counts and two difference kinds.

## Verification

- The original gate failed all four initial fixture groups. A fifth regression reproduced a commented-out routing section accepted as active.
- Both system and Homebrew Bash read all 55 entries with Python 3 and PyYAML installed. Counts were 8 Opus, 37 Sonnet and 10 Haiku.
- Inventory errors invalidate all three counts when no trustworthy model tier exists. Scoped list failures mark only affected tiers.
- The rule reader handles the repository's ATX headings, canonical dash lists, fenced examples and block comments. General Markdown rendering remains outside scope.

- A fresh npm pack with scripts disabled reported six missing links before the fix and three clean tiers afterward. Only the standard extraction and scoped installation layouts qualify. The gate checks layout and metadata consistency, without proving registry provenance.

## Section research

### bin/check-agent-routing.sh

- Lines 1–7. Enable strict shell error handling without Bash 4 arrays. [bash](https://www.gnu.org/software/bash/manual/html_node/The-Set-Builtin.html).
- Lines 8–18. Reject unsupported arguments with a usage exit. [cd](https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html).
- Lines 19–23. Isolate root discovery from CDPATH and source shared output helpers. [cd](https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html).
- Lines 24–28. Retain canonical report metadata for JSON consumers. [json](https://docs.python.org/3/library/json.html).
- Lines 29–34. Quote the embedded Python program to keep shell expansion out of regular expressions. [heredoc](https://www.gnu.org/software/bash/manual/html_node/Redirections.html).
- Lines 35–38. Use the local metadata reader without creating bytecode in the checkout. [py](https://docs.python.org/3/using/cmdline.html).
- Lines 39–45. Keep separate claimed and observed sets for each tier. [sets](https://docs.python.org/3/library/stdtypes.html).
- Lines 46–52. Associate errors with affected tiers and route human diagnostics to stderr. [sys](https://docs.python.org/3/library/sys.html).
- Lines 53–63. Enumerate real directory entries and reject an absent or empty catalog. [path](https://docs.python.org/3/library/pathlib.html).
- Lines 64–66. Load the leading mapping with the existing safe YAML reader and duplicate key checks. [yaml](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 67–75. Map aliases and pinned model identifiers onto the three locally supported tiers. [claude](https://code.claude.com/docs/en/sub-agents).
- Lines 76–79. Surface unreadable inputs and invalid alias targets as profile failures. [path](https://docs.python.org/3/library/pathlib.html).
- Lines 80–87. Skip fenced content until a matching marker of sufficient length. [md](https://spec.commonmark.org/0.31.2/).
- Lines 88–98. Ignore block comments and recognize backtick and tilde examples. [md](https://spec.commonmark.org/0.31.2/).
- Lines 99–102. Limit archive handling to standard npm package locations. [npm](https://docs.npmjs.com/cli/v11/commands/npm-install/).
- Lines 103–104. Treat repository directories and linked worktree gitfiles as source markers. [Git](https://git-scm.com/docs/gitrepository-layout).
- Lines 105–111. Require matching package names and versions in both manifests. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 112–123. Resolve sibling aliases from the router's Agent Library entries. [regex](https://docs.python.org/3/library/re.html).
- Lines 124–130. Require an exact match between exclusions and declared aliases. [JSR](https://jsr.io/docs/package-configuration).
- Lines 131–140. Derive each omitted alias tier from its regular canonical file. [path](https://docs.python.org/3/library/pathlib.html).
- Lines 141–147. Handle a missing rule document and decode its optional UTF-8 signature. [path](https://docs.python.org/3/library/pathlib.html).
- Lines 148–154. Bound the exact routing heading by the next level-one or level-two heading. [md](https://spec.commonmark.org/0.31.2/).
- Lines 155–160. Match whole policy lists and reject unfamiliar bold tier labels. [re](https://docs.python.org/3/library/re.html).
- Lines 161–165. Check duplicate names and tier lines before converting to sets. [sets](https://docs.python.org/3/library/stdtypes.html).
- Lines 166–172. Require all three tier declarations in one routing section. [sets](https://docs.python.org/3/library/stdtypes.html).
- Lines 173–183. Compare both set differences in stable order, keeping aliases separate. [sets](https://docs.python.org/3/library/stdtypes.html).
- Lines 184–189. Encode errors and counts with the standard serializer. [json](https://docs.python.org/3/library/json.html).
- Lines 190–193. Keep human summaries on stderr and return drift through process status. [sys](https://docs.python.org/3/library/sys.html).

### tests/agent-routing.test.mjs

- Lines 1–9. Define deterministic rule input for the Node test runner. [test](https://nodejs.org/api/test.html).
- Lines 10–15. Create isolated directories with cleanup after each test. [fs](https://nodejs.org/api/fs.html).
- Lines 16–23. Copy only checker dependencies into the fixture. [fs](https://nodejs.org/api/fs.html).
- Lines 24–29. Write three minimal agent profiles and their matching rule. [fs](https://nodejs.org/api/fs.html).
- Lines 30–34. Capture the process streams and enforce a bounded runtime. [cp](https://nodejs.org/api/child_process.html).
- Lines 35–48. Verify status, metadata, tier accounting and drift agree. [assert](https://nodejs.org/api/assert.html).
- Lines 49–64. Exercise a sibling link, pinned identifier, UTF-8 signature and CRLF input. [fs](https://nodejs.org/api/fs.html).
- Lines 65–79. Reject body examples, duplicate keys, open headers and unknown model names. [yaml](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 80–95. Exercise missing inventories, repeated sections and bad claims. [assert](https://nodejs.org/api/assert.html).
- Lines 96–106. Verify both missing directions for an exchanged pair. [assert](https://nodejs.org/api/assert.html).
- Lines 107–113. Keep human output on stderr and check usage failures. [cp](https://nodejs.org/api/child_process.html).
- Lines 114–125. Exclude comments, fenced examples and unrelated heading prefixes. [md](https://spec.commonmark.org/0.31.2/).
- Lines 126–129. Fail on unresolved aliases even when all other profiles match. [fs](https://nodejs.org/api/fs.html).
- Lines 130–142. Emulate the extracted package layout with aligned manifests and router metadata. [npm](https://docs.npmjs.com/cli/v11/commands/npm-install/).
- Lines 143–148. Reject wrong tiers and wildcard exclusions. [JSR](https://jsr.io/docs/package-configuration).
- Lines 149–153. Require a real checkout link when a worktree marker exists. [Git](https://git-scm.com/docs/gitrepository-layout).
