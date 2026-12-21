# Keep public examples consistent with the released catalog

The numbered catalog has 23 categories with 151 distinct declared references. Four
named skills add two further references. Git tracks 55 agent names including six
aliases, while the package exposes 49 regular profiles. Use the existing discovery
module for the skill sets and compare the README examples with the current router.

## Offline copy

The short index occupies lines 1–141 and the heading occupies lines 142–144.
The remaining 568 lines match CONVENTIONS.md at 9d1efbaa byte for byte.
Reuse the [section research](../verify-conventions-guide/design.md) for that exact
source. Add 144 to each source coordinate for this copy. The old generated offsets
predate the named skills. Require the source, prior review and concatenated bytes to
match before using the 86 ranges. The 105 source URLs were reopened for this review.
Retrieval establishes availability, without verifying account-specific settings.

Regeneration preserves ordinary mode bits after umask filtering on an existing file.
New files still honor the caller's umask. Replacement uses a same-directory temporary
file and rename. Only one process should edit the guide at a time. Ownership, extended
attributes and ACLs are outside the portable mode test.

## Verification

Four failing cases demonstrated the old counts, routes, separator and mode behavior.
All 23 targeted checks passed. The local count gate verified 229 rules, 37 commands,
39 template files and 37 platform entries. No provider sign-in or production action
was attempted. Confidence is high for the local catalog and the generated file.

## Section review

### llms.txt

- Lines 1–4. Distinguish numbered categories, named skills and canonical profiles. [llmstxt.org](https://llmstxt.org/).
- Lines 5–9. Preserve local installation and companion guide links. [llmstxt.org](https://llmstxt.org/).
- Lines 10–21. Keep client discovery and routing links together. [agentskills.io](https://agentskills.io/specification).
- Lines 22–47. Check the canonical numbered skill entry points. [agentskills.io](https://agentskills.io/specification).
- Lines 48–54. Count named release skills separately. [agentskills.io](https://agentskills.io/specification).
- Lines 55–84. Use one local or HTTPS destination per index item. [llmstxt.org](https://llmstxt.org/).
- Lines 85–138. Check canonical profile files without relying on symlink aliases. [code.claude.com](https://code.claude.com/docs/en/sub-agents).
- Lines 139–141. Retain the skill validation command. [agentskills.io](https://agentskills.io/specification).

### llms-full.txt

- Lines 1–4. Distinguish numbered categories, named skills and canonical profiles. [llmstxt.org](https://llmstxt.org/).
- Lines 5–9. Preserve local installation and companion guide links. [llmstxt.org](https://llmstxt.org/).
- Lines 10–21. Keep client discovery and routing links together. [agentskills.io](https://agentskills.io/specification).
- Lines 22–47. Check the canonical numbered skill entry points. [agentskills.io](https://agentskills.io/specification).
- Lines 48–54. Count named release skills separately. [agentskills.io](https://agentskills.io/specification).
- Lines 55–84. Use one local or HTTPS destination per index item. [llmstxt.org](https://llmstxt.org/).
- Lines 85–138. Check canonical profile files without relying on symlink aliases. [code.claude.com](https://code.claude.com/docs/en/sub-agents).
- Lines 139–141. Retain the skill validation command. [agentskills.io](https://agentskills.io/specification).
- Lines 142–144. Separate the byte-preserved index and conventions with one heading. [nodejs.org](https://nodejs.org/api/buffer.html).

### bin/sync-llms.mjs

- Lines 1–9. Resolve inputs from the installed script directory. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 10–18. Check UTF-8 input and reject empty content and NULs. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 19–26. Require explicit writes and reject nonregular output. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 27–37. Keep the final index line separate from the next Markdown heading. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 38–46. Restore ordinary file modes before replacing the output and clean up on failure. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 47–55. Return the documented command status without masking failures. [nodejs.org](https://nodejs.org/api/child_process.html).

### tests/conventions-guide.test.mjs

- Lines 1–31. Isolate the generator and run from another working directory. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 32–49. Keep previous output intact for malformed and linked sources. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 50–60. Preserve hard-linked input and CRLF bytes. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 61–71. Separate project choices from live account evidence. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 72–81. Test a missing final newline against the exact expected bytes. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 82–94. Apply a restrictive umask to the subprocess only. [nodejs.org](https://nodejs.org/api/child_process.html).

### tests/catalog-guides.test.mjs

- Lines 1–37. Require each skill and profile to resolve in the source inventory. [agentskills.io](https://agentskills.io/specification).
- Lines 38–43. Check the exact long guide against both sources. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 44–69. Preserve files under drift and invalid calls. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 70–85. Test product-specific instruction markers. [developers.openai.com](https://developers.openai.com/codex/guides/agents-md/).
- Lines 86–100. Compare distinct reference counts from named and numbered skills. [agentskills.io](https://agentskills.io/specification).
- Lines 101–128. Require the documented task sequences to match active route prefixes. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 129–142. Verify agent links resolve to canonical files. [code.claude.com](https://code.claude.com/docs/en/sub-agents).
- Lines 143–148. Keep local discovery separate from authenticated account access. [antigravity.google](https://antigravity.google/docs/cli/reference/).

### README.md

- Lines 1–24. Check package identity and verify totals independently using tracked sources. [github.com](https://github.com/heymegabyte/agent-skills).
- Lines 25–30. Keep recurring checks independent of GitHub Actions. [docs.github.com](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows).
- Lines 31–44. Choose the task and client before selecting skills. [agentskills.io](https://agentskills.io/specification).
- Lines 45–51. Describe the user outcome and required verification. [playwright.dev](https://playwright.dev/docs/best-practices).
- Lines 52–59. Identify the GitHub skill command and its client requirements. [cli.github.com](https://cli.github.com/manual/gh_skill_install).
- Lines 60–63. Separate marketplace registration from plugin installation. [code.claude.com](https://code.claude.com/docs/en/discover-plugins).
- Lines 64–69. Use the installed project command for local verification. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-install/).
- Lines 70–77. Keep registry and checkout paths distinct. [jsr.io](https://jsr.io/docs/using-packages).
- Lines 78–84. Check the project compatibility directories before using them. [opencode.ai](https://opencode.ai/docs/rules/).
- Lines 85–90. Verify Gemini workspace discovery independently of authentication. [geminicli.com](https://geminicli.com/docs/cli/using-agent-skills/).
- Lines 91–92. Document the Antigravity sign-in command. [antigravity.google](https://antigravity.google/docs/cli/reference/).
- Lines 93–96. Explain client-specific context discovery and link the shared reference. [code.claude.com](https://code.claude.com/docs/en/memory).
- Lines 97–136. Distinguish tracked platform variants from active client behavior. [antigravity.google](https://antigravity.google/docs/rules/).
- Lines 137–166. Cross-check each numbered category against tracked documents. [agentskills.io](https://agentskills.io/specification).
- Lines 167–181. Use canonical agent paths and describe observable deliverables. [code.claude.com](https://code.claude.com/docs/en/sub-agents).
- Lines 182–198. Identify project release targets and record test conditions. [developer.chrome.com](https://developer.chrome.com/docs/lighthouse/overview).
- Lines 199–215. Align identity and service choices with local stack conventions. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 216–236. Check template paths and separate planning from execution. [github.com](https://github.com/heymegabyte/agent-skills).
- Lines 237–258. Check source tooling and metadata prerequisites. [agentskills.io](https://agentskills.io/specification).
- Lines 259–272. Explain catalog coverage and separate checks. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 273–283. Distinguish local client compilation from provider integration. [www.typescriptlang.org](https://www.typescriptlang.org/tsconfig/strict.html).
- Lines 284–294. Distinguish plugin diagnostic results from live client activation. [code.claude.com](https://code.claude.com/docs/en/discover-plugins).
- Lines 295–306. Separate local server inventory from live upstream authorization. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/basic/authorization).
- Lines 307–312. Keep offline release fixtures separate from registry publication. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-install/).
- Lines 313–332. Check the eight route labels and exact category or guide destinations. [agentskills.io](https://agentskills.io/specification).
- Lines 333–342. Limit credentials to authorized environments and test billing before deployment. [developers.cloudflare.com](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/).
- Lines 343–348. Verify old URL destinations and redirects. [developers.google.com](https://developers.google.com/search/docs/crawling-indexing/301-redirects).
- Lines 349–354. Test contact actions with controlled fixtures. [playwright.dev](https://playwright.dev/docs/best-practices).
- Lines 355–360. Distinguish directions URLs from keyed APIs. [developers.google.com](https://developers.google.com/maps/documentation/urls/get-started).
- Lines 361–366. Verify duplicate delivery handling with controlled recipients. [docs.stripe.com](https://docs.stripe.com/webhooks).
- Lines 367–372. Respect an explicit request to stop at recommendations. [agentskills.io](https://agentskills.io/specification).
- Lines 373–378. Test email sign-in expiry, replay and navigation. [playwright.dev](https://playwright.dev/docs/best-practices).
- Lines 379–384. Check idempotency before replaying workflow actions. [developers.cloudflare.com](https://developers.cloudflare.com/workflows/build/rules-of-workflows/).
- Lines 385–390. Require independent user value for each generated page. [developers.google.com](https://developers.google.com/search/docs/essentials/spam-policies).
- Lines 391–396. Distinguish a supplied domain from authorization for changes. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 397–406. State the evidence expected for each request. [playwright.dev](https://playwright.dev/docs/best-practices).
- Lines 407–413. Use repeatable tests and scope external actions. [playwright.dev](https://playwright.dev/docs/best-practices).
- Lines 414–417. Verify the feedback link targets issue creation. [docs.github.com](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-an-issue).
- Lines 418–422. Retain the repository license and attribution. [github.com](https://github.com/heymegabyte/agent-skills/blob/main/LICENSE).
