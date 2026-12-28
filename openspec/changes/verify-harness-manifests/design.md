## Decision

Keep the current CLI and generated formats. Use explicit modes and complete validation before writing. Stage changed files next to their destinations. Renaming replaces each file atomically. An interruption during the rename sequence can still require a rerun.

The catalog uses existing Python metadata validation and Node 24. Policy checks use the existing managed block renderer. Git verifies the checkout revision while the policy digest identifies the actual working copy contents. The checkout may contain local changes.

## Research by section

### bin/gen-harness-manifests.mjs

- Lines 1–30. Resolve files from the module URL. Reject malformed UTF-8 before projecting text and preserve leading BOM bytes for local instructions. [Node paths](https://nodejs.org/api/url.html#urlfileurltopathurl-options) [Text decoding](https://encoding.spec.whatwg.org/)
- Lines 31–46. Keep the repository's 32 managed destinations. Each client applies its own discovery and precedence rules. [Codex](https://developers.openai.com/codex/guides/agents-md/) [Claude](https://code.claude.com/docs/en/memory) [Gemini](https://geminicli.com/docs/cli/gemini-md/) [Copilot](https://docs.github.com/en/copilot/customizing-copilot/adding-repository-custom-instructions-for-github-copilot)
- Lines 47–70. Use strict parsing and inspect tokens for duplicate options. Separate inspection from installation and require source arguments for projections. [Node argument parsing](https://nodejs.org/api/util.html#utilparseargsconfig)
- Lines 71–88. Inspect each constant destination path component with lstat. A missing manifest may be generated. Missing policy targets and redirected paths fail. [Node file status](https://nodejs.org/docs/latest-v24.x/api/fs.html#fslstatsyncpath-options) [Path handling](https://nodejs.org/api/path.html)
- Lines 89–112. Open unique sibling files exclusively and close each descriptor before replacement. Validation failures leave earlier files untouched. [Node filesystem](https://nodejs.org/docs/latest-v24.x/api/fs.html) [Rename semantics](https://man7.org/linux/man-pages/man2/rename.2.html)
- Lines 113–121. Check both the physical root and HEAD in the selected checkout. Remove inherited Git overrides from this command only. [Git revision parsing](https://git-scm.com/docs/git-rev-parse) [Git hook environment](https://git-scm.com/docs/githooks)
- Lines 122–144. Use the canonical bytes and separately supplied previous policy for managed updates. Collect all validated replacements before mutation. [Hashing](https://nodejs.org/api/crypto.html#cryptocreatehashalgorithm-options) [UTF-8 decoding](https://encoding.spec.whatwg.org/)
- Lines 145–155. Emit one complete structured receipt after all changes finish. Let stdout drain naturally. [JSON interchange](https://www.rfc-editor.org/rfc/rfc8259) [Process termination](https://nodejs.org/api/process.html#processexitcode)
- Lines 156–175. Validate semantic versions and compare the declared Claude skill directories to catalog discovery, including duplicates and omissions. [SemVer](https://semver.org/) [Claude plugin manifest](https://code.claude.com/docs/en/plugins-reference) [Skill layout](https://agentskills.io/specification)
- Lines 176–195. Read the two plain policy fields from the leading header only. Reject duplicate declarations, empty values and body lookalikes. Hash the entire canonical source. [Frontmatter](https://docs.github.com/en/contributing/writing-for-github-docs/using-yaml-frontmatter) [Unique mapping keys](https://yaml.org/spec/1.2.2/) [Node hashes](https://nodejs.org/api/crypto.html)
- Lines 196–211. Require a real rule directory and select regular Markdown entries at its top level. [Directory entries](https://nodejs.org/api/fs.html#class-fsdirent)
- Lines 212–239. Retain the ordered local rule subset and keep its projection separate from native loading. [OpenCode instructions](https://opencode.ai/docs/instructions/) [Codex scope](https://developers.openai.com/codex/guides/agents-md/)
- Lines 240–255. Dispatch inspection before any generation. Check skill declarations and rule existence before composing manifests. [Skill specification](https://agentskills.io/specification) [Node process I/O](https://nodejs.org/api/process.html)
- Lines 256–272. Preserve the native Codex skill directory and the deduplicated companion asset inventory. [Plugin packaging](https://developers.openai.com/codex/plugins/build) [Skill discovery](https://developers.openai.com/codex/skills)
- Lines 273–285. Keep the OpenCode inventory distinct from client settings in opencode.json or opencode.jsonc. [OpenCode configuration](https://opencode.ai/docs/config/) [Instruction files](https://opencode.ai/docs/instructions/)
- Lines 286–304. Retain the companion Kimi locale fields and relative paths. Native skill discovery is a separate client operation. [Kimi skills](https://moonshotai.github.io/kimi-cli/en/customization/skills.html) [Kimi agents](https://moonshotai.github.io/kimi-cli/en/customization/agents.html)
- Lines 305–319. Compare serialized bytes before staging replacements. Report drift in check mode and preserve unchanged file timestamps. [JSON syntax](https://www.rfc-editor.org/rfc/rfc8259) [Buffer comparison](https://nodejs.org/api/buffer.html#bufequalsotherbuffer)
- Lines 320–336. Keep inventory import inert and allow CLI diagnostics to drain before unsuccessful termination. [ES module entry point](https://nodejs.org/api/esm.html#importmetamain) [Exit code](https://nodejs.org/api/process.html#processexitcode)

### tests/harness-manifests.test.mjs

- Lines 1–16. Declare synthetic versions, policy headers, skill directories and the three generated outputs. [Skill structure](https://agentskills.io/specification) [Semantic versions](https://semver.org/)
- Lines 17–34. Copy the minimal executable dependencies into temporary directories with spaces and clean up after each test. [Test lifecycle](https://nodejs.org/api/test.html) [Temporary directories](https://nodejs.org/api/fs.html)
- Lines 35–48. Use bounded subprocesses with a disposable home and explicit environment. Verify stdout from a real module import. [Child processes](https://nodejs.org/api/child_process.html) [ES modules](https://nodejs.org/api/esm.html)
- Lines 49–60. Create local Git fixtures with an isolated identity and a real revision. [Git commit](https://git-scm.com/docs/git-commit) [Git HEAD](https://git-scm.com/docs/git-rev-parse)
- Lines 61–73. Feed misspellings, conflicting modes and duplicates to the CLI and verify unchanged sentinel data. [Argument parsing](https://nodejs.org/api/util.html#utilparseargsconfig)
- Lines 74–93. Mutate plugin versions, inventories and policy headers independently. [Claude plugin metadata](https://code.claude.com/docs/en/plugins-reference) [YAML mappings](https://yaml.org/spec/1.2.2/)
- Lines 94–103. Introduce a redirected final directory and verify neither the linked file nor earlier outputs change. [Filesystem links](https://nodejs.org/api/fs.html)
- Lines 104–118. Check stable list order, missing output, unchanged modification times, consistent policy digests and drift reporting. [File statistics](https://nodejs.org/api/fs.html#class-fsstats) [Digests](https://nodejs.org/api/crypto.html)
- Lines 119–135. Mutate the final target with missing, undecodable, malformed and linked content. Assert the first local paragraph is untouched. [Text decoding](https://encoding.spec.whatwg.org/) [File status](https://nodejs.org/api/fs.html)
- Lines 136–160. Reject incorrect revisions and nested roots. Parse all 32 receipts across install, check and repeat installation. [Git roots](https://git-scm.com/docs/git-rev-parse) [JSON](https://www.rfc-editor.org/rfc/rfc8259)

## Verification

The six new test groups failed on the original generator and passed after the changes. The existing catalog and publication suites passed alongside them. The repository check matched three manifests with 27 skills and 22 standing rules. Live provider loading was outside this local generation check.
