# Platform inventory verification

## Decision

Read the same NUL-delimited index used by the catalog counters. A file must be tracked and present as a file. A directory must contain a tracked file that remains present. Paths use forward slashes and a terminal slash marks a directory.

A variant counts one repository entry, including compatibility files. These checks cannot establish discovery by an installed client or inclusion in every distribution.

## Section research

### platforms.json

- Lines 1–3. Count tracked adapters separately from supported clients or packages. [git](https://git-scm.com/docs/git-ls-files).
- Lines 4–8. AGENTS.md is a project instruction convention. Separate it from skill discovery. [agents](https://agents.md/).
- Lines 9–9. The directory contains nested skill entries. Clients decide which roots to scan. [skills](https://developers.openai.com/codex/skills/).
- Lines 10–10. The checked-in JetBrains rule uses the project rules directory. [jb](https://www.jetbrains.com/help/ai-assistant/configure-project-rules.html).
- Lines 11–11. Pass the conventions file explicitly when starting Aider. [aider](https://aider.chat/docs/usage/conventions.html).
- Lines 12–12. Amazon Q reads project rules from a dedicated folder. [amazon](https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/context-project-rules.html).
- Lines 13–13. Amp documents AGENTS.md. Retain AMP.md as a compatibility surface. [amp](https://ampcode.com/docs/customize/agents-md).
- Lines 14–15. Keep project rules distinct from the older guidelines file. [augment](https://docs.augmentcode.com/setup-augment/guidelines).
- Lines 16–16. The Bolt prompt file is present. Automatic discovery remains unverified. [bolt](https://support.bolt.new/building/intro-llms).
- Lines 17–17. The project memory file has a different role from plugin registration. [claude](https://code.claude.com/docs/en/memory).
- Lines 18–18. The plugin directory holds the release manifest. [plugin](https://code.claude.com/docs/en/plugins-reference).
- Lines 19–19. Preserve the repository's single-file Cline configuration. [cline](https://docs.cline.bot/features/cline-rules).
- Lines 20–24. An alternate filename requires fallback configuration and lower priority than AGENTS.md. [codex](https://developers.openai.com/codex/guides/agents-md/).
- Lines 25–25. Track the plugin manifest separately from repository instructions. [codexPlugin](https://developers.openai.com/codex/plugins/).
- Lines 26–26. Count Continue rules once per directory. [continue](https://docs.continue.dev/customize/rules).
- Lines 27–31. Repository-wide guidance remains supported. [copilot](https://docs.github.com/en/copilot/concepts/prompting/response-customization).
- Lines 32–36. The path-specific adapter uses applyTo metadata for matching files. [copilot](https://docs.github.com/en/copilot/concepts/prompting/response-customization).
- Lines 37–38. Count the project rule directory and compatibility file separately. [cursor](https://cursor.com/docs/context/rules).
- Lines 39–39. The repository skill provides an explicit Markdown entry. [devin](https://docs.devin.ai/product-guides/skills).
- Lines 40–40. Gemini context discovery uses GEMINI.md. [gemini](https://geminicli.com/docs/cli/gemini-md/).
- Lines 41–41. A local recipe differs from automatic instructions. [goose](https://goose-docs.ai/docs/guides/recipes/storing-recipes/).
- Lines 42–42. Junie guidelines have their own location and client settings. [junie](https://junie.jetbrains.com/docs/guidelines-and-memory.html).
- Lines 43–43. Keep Kilo rule paths independent of Roo's release status. [kilo](https://kilo.ai/docs/customize/custom-rules).
- Lines 44–44. The compatibility manifest is generated here. Client loading requires separate verification. [kimi](https://moonshotai.github.io/kimi-cli/en/customization/skills.html).
- Lines 45–45. Project steering uses the repository directory. [kiro](https://kiro.dev/docs/steering/).
- Lines 46–46. Workspace instructions and the generated configuration have distinct roles. [opencode](https://opencode.ai/docs/rules/).
- Lines 47–47. The repository retains a microagent file. No claim about automatic loading follows from the path. [openhands](https://github.com/OpenHands/OpenHands/blob/main/AGENTS.md).
- Lines 48–48. Keep the existing filename without promising auto-detection. [qodo](https://docs.qodo.ai).
- Lines 49–49. Preserve lowercase replit.md. [replit](https://docs.replit.com/references/project-setup/replit-dot-md).
- Lines 50–50. The upstream extension is archived. Retain its compatibility directory. [roo](https://github.com/RooCodeInc/Roo-Code).
- Lines 51–55. Zed still recognizes the generic compatibility file. [zed](https://zed.dev/docs/ai/instructions).
- Lines 56–56. Directory content provides project-specific guidelines. [tabnine](https://docs.tabnine.com/main/getting-started/tabnine-agent/guidelines).
- Lines 57–57. Count the checked-in IDE project rules once. [trae](https://docs.trae.ai/ide/rules).
- Lines 58–58. Treat the Void directory as an inventory entry only. [void](https://github.com/voideditor/void).
- Lines 59–62. Preserve the directory and single-file formats separately without assuming current discovery. [windsurf](https://docs.windsurf.com/windsurf/cascade/memories).

### README.md

- Lines 129–134. Define what the platform count measures before listing examples. [git](https://git-scm.com/docs/git-ls-files).
- Lines 135–137. The table records actual rule paths and frontmatter from the repository. [cursor](https://cursor.com/docs/context/rules).
- Lines 138–144. Distinguish repository-wide instructions and path-specific matching. [copilot](https://docs.github.com/en/copilot/concepts/prompting/response-customization).
- Lines 145–146. Give the explicit conventions file option. [aider](https://aider.chat/docs/usage/conventions.html).
- Lines 147–149. Explain the fallback filename and primary project instructions. [codex](https://developers.openai.com/codex/guides/agents-md/).
- Lines 150–154. Point Amp to AGENTS.md while preserving the older file. [amp](https://ampcode.com/docs/customize/agents-md).
- Lines 155–159. The examples describe rule locations for individual adapters. [amazon](https://docs.aws.amazon.com/amazonq/latest/qdeveloper-ug/context-project-rules.html).
- Lines 160–164. Mark the archived extension explicitly. [roo](https://github.com/RooCodeInc/Roo-Code).
- Lines 165–168. Omit an unsupported detection claim. [qodo](https://docs.qodo.ai).

### bin/check-doc-counts.mjs

- Lines 1–19. Use Git argument arrays relative to the module directory. Preserve structured errors. [proc](https://nodejs.org/api/child_process.html).
- Lines 20–28. Report missing input files while continuing the audit. [fs](https://nodejs.org/api/fs.html).
- Lines 29–38. Check repeated references independently. [test](https://nodejs.org/api/test.html).
- Lines 39–50. Fail a missing, malformed or empty platform list before comparing totals. [git](https://git-scm.com/docs/git-ls-files).
- Lines 51–63. Check stable identifiers, tool labels and portable path characters. [path](https://nodejs.org/api/path.html).
- Lines 64–74. Reject empty components and aliases before inspecting the working tree. [path](https://nodejs.org/api/path.html).
- Lines 75–87. Check the declared kind and require at least one surviving tracked file under a directory. [fs](https://nodejs.org/api/fs.html).
- Lines 88–108. Check category rows and counts in the catalog's fixed Markdown table format. [table](https://github.github.com/gfm/#tables-extension-).
- Lines 109–126. Exclude fenced checklist examples and respect closing fence length. [markdown](https://spec.commonmark.org/0.31.2/#fenced-code-blocks).
- Lines 127–144. Read NUL-delimited index entries to preserve whitespace and count top-level documents. [git](https://git-scm.com/docs/git-ls-files).
- Lines 145–151. Derive the remaining category totals and pass the same tracked file set to platform validation. [git](https://git-scm.com/docs/git-ls-files).
- Lines 152–169. Require the documented reference and platform totals. [test](https://nodejs.org/api/test.html).
- Lines 170–178. Validate the support heading separately from the HTML badge. [markdown](https://spec.commonmark.org/0.31.2/#fenced-code-blocks).
- Lines 179–189. Compare published agent and skill counts against the index. [claude](https://code.claude.com/docs/en/memory).
- Lines 190–198. Check list size and numbering separately. [markdown](https://spec.commonmark.org/0.31.2/#fenced-code-blocks).
- Lines 199–213. Scope summary checks to repository entry documents. [agents](https://agents.md/).
- Lines 214–231. Distinguish catalog totals from examples of agent counts. [test](https://nodejs.org/api/test.html).
- Lines 232–241. Convert validation errors into a failing process status. [cli](https://nodejs.org/api/process.html).
- Lines 242–249. Permit an unborn branch while preserving structured report metadata. [git](https://git-scm.com/docs/git-ls-files).
- Lines 250–266. Route human diagnostics to stderr and reserve stdout for JSON. [cli](https://nodejs.org/api/process.html).

### tests/check-doc-counts.test.mjs

- Lines 1–14. Isolate temporary files and cleanup. [fs](https://nodejs.org/api/fs.html).
- Lines 15–23. Copy the real launchers to a disposable repository. [proc](https://nodejs.org/api/child_process.html).
- Lines 24–44. Use a minimal catalog and a real category table. [table](https://github.github.com/gfm/#tables-extension-).
- Lines 45–64. Include a newline path and tracked examples of both kinds. [git](https://git-scm.com/docs/git-ls-files).
- Lines 65–76. Exercise the shell entrypoint from another directory. [proc](https://nodejs.org/api/child_process.html).
- Lines 77–91. Untracked notes must not inflate catalog totals. [git](https://git-scm.com/docs/git-ls-files).
- Lines 92–108. Alter several published claims in one run. [test](https://nodejs.org/api/test.html).
- Lines 109–128. Compare structured failures with human diagnostics. [cli](https://nodejs.org/api/process.html).
- Lines 129–150. Exercise malformed manifests and missing files. [fs](https://nodejs.org/api/fs.html).
- Lines 151–162. Verify a shorter nested fence cannot end a longer example. [markdown](https://spec.commonmark.org/0.31.2/#fenced-code-blocks).
- Lines 163–183. Detect duplicate aliases and absent index metadata. [git](https://git-scm.com/docs/git-ls-files).
- Lines 184–212. Reject mismatched kinds, noncanonical names, empty directories and local-only files. [fs](https://nodejs.org/api/fs.html).
- Lines 213–221. A local replacement cannot hide deletion of every tracked descendant. [git](https://git-scm.com/docs/git-ls-files).
- Lines 222–243. Mutate labels and IDs independently of tracked paths. [test](https://nodejs.org/api/test.html).
- Lines 244–250. Keep the badge accurate while introducing a stale heading. [test](https://nodejs.org/api/test.html).

### package.json

- Lines 62–62. Run inventory and plugin schema tests with the existing manifest suite in the catalog gate. [npm](https://docs.npmjs.com/cli/v11/using-npm/scripts/).
