## Decision

The routing table counts each filename, including sibling aliases. Use the same unit in the fallback check. Decode each leading YAML mapping through the shared profile reader, preserving duplicate-key rejection and alias boundaries. The wrapper keeps its prior shell entry point and JSON fields. The Python reader needs PyYAML in the active environment.

## Research by section

### bin/check-agent-fallback.sh

- Lines 1–18. Keep the Bash CLI compatible with the local gate and reject unsupported options. [Bash exit statuses](https://man7.org/linux/man-pages/man1/bash.1.html) [Python environments](https://docs.python.org/3/library/venv.html)
- Lines 19–28. Resolve the checkout before invoking the common JSON metadata helper. Keep the metadata argument quoted. [Bash parameter expansion](https://man7.org/linux/man-pages/man1/bash.1.html) [JSON grammar](https://www.rfc-editor.org/rfc/rfc8259.html)
- Lines 29–43. Use one Python process, disable bytecode writes and import the reader from the repository. [Command-line flags](https://docs.python.org/3/using/cmdline.html) [Import path](https://docs.python.org/3/library/sys.html)
- Lines 44–62. Preserve the offending name and canonical field labels. Resolve supported alias pairs and reject disagreements. [Model selection](https://code.claude.com/docs/en/model-config) [Full matching](https://docs.python.org/3/library/re.html)
- Lines 63–80. Reject missing or invalid inventories and malformed YAML. Count sibling aliases by filename and rely on the shared reader for resolved path checks. [YAML scalars](https://yaml.org/spec/1.2.2/#732-single-quoted-style) [PyYAML](https://pyyaml.org/wiki/PyYAMLDocumentation) [Path resolution](https://docs.python.org/3/library/pathlib.html)
- Lines 81–95. Check effort labels and Sonnet fallback values against local policy. The local fields require a launcher that interprets them. [Supported subagent settings](https://code.claude.com/docs/en/sub-agents) [Effort reference](https://platform.claude.com/docs/en/build-with-claude/effort)
- Lines 96–105. Keep diagnostics on stderr and use the encoder for the complete machine-readable envelope. [JSON encoding](https://docs.python.org/3/library/json.html) [System streams](https://docs.python.org/3/library/sys.html)

### agents/ceo.md

- Lines 7–10. Preserve the primary Opus tier and add Sonnet with high effort under the local quota policy. The tracked meta-orchestrator alias inherits these fields. [Subagent model selection](https://code.claude.com/docs/en/sub-agents) [Git symlinks](https://git-scm.com/docs/git-config)

### agents/computer-use-operator.md

- Lines 7–10. Keep primary model and effort intact while declaring the same fallback metadata. Tool access and approvals stay unchanged. [Subagent configuration](https://code.claude.com/docs/en/sub-agents) [Effort levels](https://platform.claude.com/docs/en/build-with-claude/effort)

### tests/agent-fallback.test.mjs

- Lines 1–19. Invoke the public Bash entry point from a separate directory and capture status and output independently. [Child processes](https://nodejs.org/api/child_process.html) [Node tests](https://nodejs.org/docs/latest-v24.x/api/test.html)
- Lines 20–44. Copy the minimal parser dependencies into a disposable fixture and validate the metadata and exit status. [Temporary directories](https://nodejs.org/api/fs.html) [JSON objects](https://www.rfc-editor.org/rfc/rfc8259.html)
- Lines 45–62. Verify bare and quoted YAML, pinned identifiers, alternate field names, aliases and Markdown body boundaries. [YAML specification](https://yaml.org/spec/1.2.2/) [Claude aliases](https://code.claude.com/docs/en/model-config)
- Lines 63–75. Exercise empty values, invalid field types, escaped filenames and conflicting alternate names. [JSON string handling](https://www.rfc-editor.org/rfc/rfc8259.html) [Assertions](https://nodejs.org/api/assert.html)
- Lines 76–89. Reject duplicate mappings, broken and escaping aliases, empty input and unknown flags. [YAML mappings](https://yaml.org/spec/1.2.2/) [Path resolution](https://docs.python.org/3/library/pathlib.html)
- Lines 90–101. Compare the actual file inventory with the routing rule in a checkout and extracted package. npm excludes symlinks from published packages. [Package contents](https://docs.npmjs.com/cli/v11/commands/npm-publish/) [Archive generation](https://docs.npmjs.com/cli/v11/commands/npm-pack/)

## Verification

- All four tests failed against the old script. The corrected checker initially reported five valid profiles and three missing fallback declarations. After two metadata edits, it reports eight compliant names.
- The extracted npm archive has seven primary Opus files. The 18 combined fallback and retry tests passed there with the source tests copied into the archive.
- The checker verifies static declarations. No provider launch, subscription change or quota exhaustion test took place.
