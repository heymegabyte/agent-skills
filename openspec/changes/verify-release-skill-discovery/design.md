# Release discovery review

The installed agy binary reported 1.6.1. Version output establishes only the local binary version. Authentication and interactive discovery remain untested. The generated files cover 27 skills in two layouts. Compare the index with the release catalog directly so local aliases cannot inflate the published set.

Use one writer per checkout. Path checks assume a stable filesystem during generation. Replacement is atomic per file. A later write failure can leave a partial refresh. Rerun the check after resolving it. Independent linked paths retain their prior contents.

## Section review

### llms.txt

- Lines 1–9. Keep the summary and offline entry points separate from the link groups. [llmstxt.org](https://llmstxt.org/).
- Lines 10–21. Route client questions to one portability guide. [llmstxt.org](https://llmstxt.org/).
- Lines 22–47. Each numbered category points to its entry file. [agentskills.io](https://agentskills.io/specification).
- Lines 48–54. Include each of the four named release directories returned by discovery. [agentskills.io](https://agentskills.io/specification).
- Lines 55–84. Use archive closure to check the distributed reference paths. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 85–138. Compare local link destinations with the profile inventory. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/).
- Lines 139–141. Keep the validation entry available alongside the catalog. [agentskills.io](https://agentskills.io/specification).

### llms-full.txt

- Lines 1–9. Keep the summary and offline entry points separate from the link groups. [llmstxt.org](https://llmstxt.org/).
- Lines 10–21. Route client questions to one portability guide. [llmstxt.org](https://llmstxt.org/).
- Lines 22–47. Each numbered category points to its entry file. [agentskills.io](https://agentskills.io/specification).
- Lines 48–54. Include each of the four named release directories returned by discovery. [agentskills.io](https://agentskills.io/specification).
- Lines 55–84. Use archive closure to check the distributed reference paths. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 85–138. Compare local link destinations with the profile inventory. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/).
- Lines 139–141. Keep the validation entry available alongside the catalog. [agentskills.io](https://agentskills.io/specification).

The suffix comes from CONVENTIONS.md. The exact concatenation test covers those bytes. The suffix requires separate content review.

### reference/multi-harness-portability.md

- Lines 1–4. Inspect the packed distribution separately from workspace discovery. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-pack).
- Lines 5–11. Check named and numbered paths against the package file inventory. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 12–15. Gemini selects instructions within configured scopes. [geminicli.com](https://geminicli.com/docs/cli/gemini-md/).
- Lines 16–26. Resolve plugin paths against the plugin root. [code.claude.com](https://code.claude.com/docs/en/plugins-reference).
- Lines 16–26. Project memory uses its own lookup rules. [code.claude.com](https://code.claude.com/docs/en/memory).
- Lines 27–30. Check Codex repository discovery using the portable directory. [developers.openai.com](https://developers.openai.com/codex/skills/).
- Lines 31–34. Use the Gemini skill listing independently of project memory. [geminicli.com](https://geminicli.com/docs/cli/using-agent-skills/).
- Lines 35–38. Account for Antigravity ancestor directories and the global name priority. [antigravity.google](https://antigravity.google/docs/skills/).
- Lines 39–42. Separate OpenCode compatibility lookup from companion inventory. [opencode.ai](https://opencode.ai/docs/skills/).
- Lines 43–46. Confirm the source directory for Kimi skills. [moonshotai.github.io](https://moonshotai.github.io/kimi-cli/en/customization/skills.html).
- Lines 47–50. Treat Cursor project rule activation separately. [cursor.com](https://cursor.com/docs/context/rules).
- Lines 51–73. Refresh the offline index before checking package closure. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-pack).

### bin/lib/skill-catalog.mjs

- Lines 1–7. Resolve the parser from the module URL. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 8–13. Inspect links without following the final component. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 14–24. Check category directories and entry types before passing paths to Python. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 25–27. Invoke the metadata parser with separate arguments and bounded output. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 28–33. Check canonical names for duplicates. [agentskills.io](https://agentskills.io/specification).
- Lines 34–40. Require regular files for declared guides. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 41–54. Collect Markdown resources in consistent order after checking the references directory and files. [agentskills.io](https://agentskills.io/specification).

### bin/gen-codex-skills.mjs

- Lines 1–22. Document both generated layouts and account for named skills. [developers.openai.com](https://developers.openai.com/codex/skills/).
- Lines 23–28. Build output paths relative to the generator. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 29–34. Validate the entire argument list before any write. [nodejs.org](https://nodejs.org/api/process.html).
- Lines 35–56. Keep Markdown fragments intact when translating relative destinations. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/).
- Lines 57–79. Preserve optional metadata and source links in both layouts. [agentskills.io](https://agentskills.io/specification).
- Lines 80–93. Inspect existing mirrors before reading and reject special files. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 94–112. Preflight ancestors and manual collisions before any changes. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 113–134. Include tracked and unignored new mirrors in visibility checks. [git-scm.com](https://git-scm.com/docs/git-ls-files).
- Lines 135–151. Rename changed files from sibling storage and prune retired mirrors last. [nodejs.org](https://nodejs.org/api/fs.html).

### tests/catalog-guides.test.mjs

- Lines 1–11. Use the repository fixture for the distributed guide. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 12–37. Compare sorted canonical paths with the complete release list after checking duplicates. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 38–43. Check the exact offline guide bytes. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 44–69. Inspect CLI exit codes and unchanged content for invalid calls. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 70–84. Verify that client instructions point to separate lookup documentation. [antigravity.google](https://antigravity.google/docs/rules/).

### tests/skill-catalog.test.mjs

- Lines 1–24. Isolate generator fixtures with cleanup after each test. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 25–40. Cross-check the Claude directory inventory with portable sources. [code.claude.com](https://code.claude.com/docs/en/plugins-reference).
- Lines 41–51. Detect manifest drift without repairing it during checks. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 52–74. Exercise missing files and ownership conflicts. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 75–89. Require unambiguous catalog routing for local resources. [agentskills.io](https://agentskills.io/specification).
- Lines 90–101. Compare the shared contract across instruction files while keeping client lookup separate. [geminicli.com](https://geminicli.com/docs/cli/gemini-md/).
- Lines 102–115. Retain fragments and external links during layout conversion. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/).
- Lines 116–140. Exercise folded strings and quoting. [yaml.org](https://yaml.org/spec/1.2.2/).
- Lines 141–157. Reject malformed skill metadata before writes. [agentskills.io](https://agentskills.io/specification).
- Lines 158–178. Verify quoted fields, lists and null values. [yaml.org](https://yaml.org/spec/1.2.2/).
- Lines 179–195. Test quoted pack claims against the category count. [yaml.org](https://yaml.org/spec/1.2.2/).
- Lines 196–217. Keep local requirement IDs unique and their unverified status explicit. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 218–239. Substitute linked inputs at six locations and exercise both generators. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 240–252. Reject unknown and duplicate flags while retaining stale files. [nodejs.org](https://nodejs.org/api/process.html).
- Lines 253–267. Verify hard link isolation and stability of untouched files. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 268–287. Reject a linked parent, a linked expected file and a linked stale alias. [nodejs.org](https://nodejs.org/api/fs.html).
