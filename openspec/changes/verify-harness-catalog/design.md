# Harness catalog preflight

## Decision

Use the parsed skill body to distinguish an instruction document from frontmatter alone. Apply the existing file inspection and strict UTF-8 decoding to every required rule and reference. Keep optional, unlisted rule files outside the validation set. The three companion inventories retain their existing format.

Each replacement remains atomic per file. Verification checks the checked-in artifacts and local fixtures. Native client installation, discovery order and model execution remain outside the test.

## Section research

### bin/gen-harness-manifests.mjs

- Lines 1–17. Generate companion inventories from the same skill documents that carry the instructions. [skills](https://agentskills.io/specification).
- Lines 18–25. Use ES module imports and the shared discovery implementation. [esm](https://nodejs.org/api/esm.html).
- Lines 26–30. Resolve the root from the module URL so the caller's working directory cannot redirect output. [url](https://nodejs.org/api/url.html).
- Lines 31–36. Retain repository-specific instruction entrypoints with their exact names. [agents](https://agents.md/).
- Lines 37–41. Include legacy and current rule paths without assuming identical discovery. [cursor](https://cursor.com/docs/context/rules).
- Lines 42–46. Scope additional instruction files to the client paths they declare. [copilot](https://docs.github.com/en/copilot/customizing-copilot/adding-repository-custom-instructions-for-github-copilot).
- Lines 47–54. Parse explicit option types and retain the original option tokens. [util](https://nodejs.org/api/util.html).
- Lines 55–58. Reject repeated options and conflicting execution modes. [util](https://nodejs.org/api/util.html).
- Lines 59–70. Require checkout identity for projection. Previous content is only needed during a migration. [util](https://nodejs.org/api/util.html).
- Lines 71–81. Check each filesystem component and allow an absent final output during initial generation. [fs](https://nodejs.org/api/fs.html).
- Lines 82–88. Inspect directory and regular-file types without following symlinks. [fs](https://nodejs.org/api/fs.html).
- Lines 89–97. Use random filenames and exclusive open for pending outputs. [crypto](https://nodejs.org/api/crypto.html).
- Lines 98–104. Close each descriptor even on a write failure. [fs](https://nodejs.org/api/fs.html).
- Lines 105–112. Remove pending temporary files after partial failure. Renames are independent per target. [fs](https://nodejs.org/api/fs.html).
- Lines 113–121. Compare the selected checkout root and HEAD against caller expectations. [git](https://git-scm.com/docs/git-rev-parse).
- Lines 122–132. Load the policy renderer only when projecting or checking instructions. [esm](https://nodejs.org/api/esm.html).
- Lines 133–141. Inspect all instruction targets and compute the changes before publishing. [fs](https://nodejs.org/api/fs.html).
- Lines 142–155. Emit policy identity and digest receipts for each target. [json](https://www.rfc-editor.org/rfc/rfc8259.html).
- Lines 156–162. Enforce core version syntax and reject zero-padded numeric prerelease identifiers. [semver](https://semver.org/).
- Lines 163–175. Match declared plugin directories with discovery and reject duplicate or missing entries. [claude](https://code.claude.com/docs/en/plugins-reference).
- Lines 176–186. Read policy metadata from the leading header. Refuse duplicate field declarations. [skills](https://agentskills.io/specification).
- Lines 187–195. Compute the policy digest over the full canonical source. [crypto](https://nodejs.org/api/crypto.html).
- Lines 196–207. Reject malformed text and whitespace-only assets. Reuse the parsed body for skill documents. [utf8](https://encoding.spec.whatwg.org/).
- Lines 208–218. Keep the first standing rules in their configured order. [opencode](https://opencode.ai/docs/config/).
- Lines 219–227. Preserve the shared coding and build policy entries in the instruction list. [opencode](https://opencode.ai/docs/config/).
- Lines 228–235. Keep routing and delivery guidance separate from individual skill references. [opencode](https://opencode.ai/docs/config/).
- Lines 236–242. Discover skills and reconcile the source plugin before output construction. [skills](https://agentskills.io/specification).
- Lines 243–248. Validate every skill body and declared or discovered reference, including path-list mode. [skills](https://agentskills.io/specification).
- Lines 249–252. Read each required rule directly. Optional unrelated rule files do not affect generation. [fs](https://nodejs.org/api/fs.html).
- Lines 253–269. Preserve the native skill path and the companion inventory of required files. [codex](https://developers.openai.com/codex/plugins/build/).
- Lines 270–282. Distinguish the compatibility inventory from native OpenCode configuration. [opencode](https://opencode.ai/docs/config/).
- Lines 283–301. Pair skill IDs with paths relative to the companion file. Native discovery still depends on skill directories. [kimi](https://github.com/moonshotai/kimi-cli/blob/main/docs/en/customization/skills.md).
- Lines 302–309. Resolve the three output paths under the source root and inspect existing entries. [path](https://nodejs.org/api/path.html).
- Lines 310–316. Compare complete bytes before scheduling replacement. Drift checks never rewrite outputs. [fs](https://nodejs.org/api/fs.html).
- Lines 317–325. Summarize the selected release and actual inventory counts. [process](https://nodejs.org/api/process.html).
- Lines 326–333. Keep imports inert and return a failing status after a command error. [esm](https://nodejs.org/api/esm.html).

### tests/harness-manifests.test.mjs

- Lines 1–8. Use the built-in runner and strict assertions for temporary CLI fixtures. [test](https://nodejs.org/api/test.html).
- Lines 9–16. Resolve the source tree relative to the test module. [url](https://nodejs.org/api/url.html).
- Lines 17–25. Register temporary directory cleanup before writing files. [fs](https://nodejs.org/api/fs.html).
- Lines 26–34. Copy the parser and generator with minimal real skill bodies, rules and plugin data. [skills](https://agentskills.io/specification).
- Lines 35–44. Bound child lifetimes and preserve stderr for failures. [child](https://nodejs.org/api/child_process.html).
- Lines 45–48. Import the target inventory independently from CLI execution. [esm](https://nodejs.org/api/esm.html).
- Lines 49–60. Capture a real temporary commit and use its HEAD for projection. [git](https://git-scm.com/docs/git-rev-parse).
- Lines 61–73. Verify inert imports and exercise unsupported and conflicting switches. [util](https://nodejs.org/api/util.html).
- Lines 74–84. Refuse malformed versions and incomplete or duplicated directory lists. [semver](https://semver.org/).
- Lines 85–93. Reject invalid frontmatter before any write. [assert](https://nodejs.org/api/assert.html).
- Lines 94–103. A redirected last output must leave the first output untouched. [fs](https://nodejs.org/api/fs.html).
- Lines 104–113. Compare high-resolution modification times and policy digests after repeated generation. [fs](https://nodejs.org/api/fs.html).
- Lines 114–118. Assert that read-only drift checks leave altered bytes intact. [fs](https://nodejs.org/api/fs.html).
- Lines 119–128. Mutate the final instruction target with missing, malformed and redirected inputs. [utf8](https://encoding.spec.whatwg.org/).
- Lines 129–135. Verify the first and alternate targets remain unchanged. [assert](https://nodejs.org/api/assert.html).
- Lines 136–145. Require the selected checkout revision and reject conflicting projection options. [git](https://git-scm.com/docs/git-rev-parse).
- Lines 146–156. Require complete repeatable JSON receipts and preserve original timestamps on no-op runs. [json](https://www.rfc-editor.org/rfc/rfc8259.html).
- Lines 157–161. Reject nested directories passed in place of the checkout root. [git](https://git-scm.com/docs/git-rev-parse).
- Lines 162–172. Exercise a real submodule declaration, required rule and primary skill. [skills](https://agentskills.io/specification).
- Lines 173–185. Compare all manifests before and after failures, including a pending rewrite. [assert](https://nodejs.org/api/assert.html).
- Lines 186–191. Reject a body containing only whitespace and malformed reference or rule bytes. [utf8](https://encoding.spec.whatwg.org/).
- Lines 192–196. Replace each fixture with a symlink to equal text and require failure. [fs](https://nodejs.org/api/fs.html).

### .kimi-plugin/plugin.json

- Lines 1–8. The generated provenance binds this inventory to a specific policy digest. [crypto](https://nodejs.org/api/crypto.html).
- Lines 9–12. Preserve the language-region locale and language-only fallback as companion metadata. [i18n](https://www.rfc-editor.org/rfc/rfc5646.html).
- Lines 13–21. Resolve the operating system and brief entries from the manifest directory. [kimi](https://github.com/moonshotai/kimi-cli/blob/main/docs/en/customization/skills.md).
- Lines 22–29. Match preference and architecture IDs to their skill names after stripping the order prefixes. [skills](https://agentskills.io/specification).
- Lines 30–37. Preserve separate build and quality entrypoints. [kimi](https://github.com/moonshotai/kimi-cli/blob/main/docs/en/customization/skills.md).
- Lines 38–45. Keep runtime verification and brand guidance as independently readable documents. [skills](https://agentskills.io/specification).
- Lines 46–53. Verify experience and motion paths resolve to distinct skill files. [kimi](https://github.com/moonshotai/kimi-cli/blob/main/docs/en/customization/skills.md).
- Lines 54–61. Preserve the media and observability names exactly. [skills](https://agentskills.io/specification).
- Lines 62–69. Keep the idea and site generation skill paths independent. [kimi](https://github.com/moonshotai/kimi-cli/blob/main/docs/en/customization/skills.md).
- Lines 70–77. Preserve the transition from category 16 to category 21 without inventing retired entries. [skills](https://agentskills.io/specification).
- Lines 78–85. Resolve visual experience and SEO entrypoints using the same relative base. [kimi](https://github.com/moonshotai/kimi-cli/blob/main/docs/en/customization/skills.md).
- Lines 86–93. Check functional and performance identifiers against the discovered catalog. [skills](https://agentskills.io/specification).
- Lines 94–101. Keep delivery and compliance entries independently addressable. [kimi](https://github.com/moonshotai/kimi-cli/blob/main/docs/en/customization/skills.md).
- Lines 102–109. Resolve the final numbered category and the first unnumbered control-plane skill. [skills](https://agentskills.io/specification).
- Lines 110–117. Keep OpenClaw and Paperclip operations distinct in the ordered set. [kimi](https://github.com/moonshotai/kimi-cli/blob/main/docs/en/customization/skills.md).
- Lines 118–123. Preserve the stage verdict entry and deterministic array order. [json](https://www.rfc-editor.org/rfc/rfc8259.html).
