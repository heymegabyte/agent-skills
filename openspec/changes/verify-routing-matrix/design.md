# Match shared cases to the catalog

The authoring report counted only local evaluation paths. The release also omitted the shared evaluator input. A positive assertion now counts as routing coverage. The CLI still reports missing skill descriptions and validates every shared target before counting coverage.

## Section research

### evals/router-routing-cases.json

- Lines 1–11. Test flow-style trigger lists against two actual search rules. [yaml](https://pyyaml.org/wiki/PyYAMLDocumentation), [search](https://developers.cloudflare.com/ai-search/).
- Lines 12–21. Exercise folded and plain lists, independently of field ordering. [yaml](https://pyyaml.org/wiki/PyYAMLDocumentation), [trigger](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 22–31. Separate database migrations from a stateless review. [d1](https://developers.cloudflare.com/d1/reference/migrations/), [deploy](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/).
- Lines 32–43. Pair implementation and payment requests with irrelevant alternatives. The retired content-linking ID could never match, so the payment case now excludes the current content skill. [tdd](https://nodejs.org/api/test.html), [stripe](https://docs.stripe.com/webhooks), [trigger](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 44–65. Test phrase boundaries, broad product intent and narrow corrections. [regex](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Word_boundary_assertion), [trigger](https://agentskills.io/skill-creation/optimizing-descriptions), [cases](https://platform.openai.com/docs/guides/evaluation-best-practices).
- Lines 66–100. Exercise specific TypeScript contracts, refactors and package release language. [ts](https://www.typescriptlang.org/docs/handbook/declaration-files/publishing.html), [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack).
- Lines 101–110. Keep language mentions and command suffixes out of type tooling. [regex](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Word_boundary_assertion), [trigger](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 111–125. Separate recovery work from general cache questions. [npm](https://docs.npmjs.com/cli/v11/commands/npm-cache), [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack).
- Lines 126–149. Distinguish project intake, preferences, architecture and a requested implementation. [agents](https://agentskills.io/client-implementation/adding-skills-support), [trigger](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 150–173. Separate voice, interface components, reduced motion and preview assets. [motion](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html), [dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [og](https://ogp.me/).
- Lines 174–197. Check analytics, brainstorming, imported artifacts and site creation. [posthog](https://posthog.com/docs/product-analytics), [cases](https://platform.openai.com/docs/guides/evaluation-best-practices), [trigger](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 198–221. Cover application foundations, visual design, editorial work and form behavior. [seo](https://developers.google.com/search/docs/fundamentals/seo-starter-guide), [form](https://www.w3.org/WAI/tutorials/forms/validation/).
- Lines 222–245. Exercise accessibility, hosting, privacy and stateful storage prompts. [dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [deploy](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/), [privacy](https://www.w3.org/TR/privacy-principles/), [do](https://developers.cloudflare.com/durable-objects/).
- Lines 246–269. Distinguish MCP inventory, OpenClaw skill loading and Paperclip campaign versus verdict intents. Local metadata defines the identifiers. [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [openclaw](https://docs.openclaw.ai/tools/skills), [review](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews).
- Lines 270–284. Use realistic substring collisions as negative controls. [regex](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Word_boundary_assertion), [trigger](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 285–297. Keep internal skill visibility separate from mock handler evaluation. [internal](https://github.com/vercel-labs/skills/blob/main/docs/creating-skills.md), [mock](https://nodejs.org/api/test.html#mocking).

### bin/audit-skill-authoring.mjs

- Lines 1–28. Keep description wording advisory and distinguish regular evaluation files from directories. [skills](https://agentskills.io/specification), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 29–60. Track active nodes and completed branches separately when identifying cycles. [graph](https://docs.python.org/3/library/graphlib.html), [sets](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 61–92. Count explicit shared positive cases once per valid skill. Only rules can use a heading in lieu of a description. [skills](https://agentskills.io/specification), [heading](https://spec.commonmark.org/0.31.2/#atx-headings), [eval](https://agentskills.io/skill-creation/evaluating-skills).
- Lines 93–120. Report unresolved graph targets and cycle witnesses separately. [graph](https://docs.python.org/3/library/graphlib.html), [sets](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 121–147. Show the fallback and routing counts in both CLI formats. [args](https://nodejs.org/api/util.html), [spawn](https://nodejs.org/api/child_process.html).

### bin/lib/audit-catalog.mjs

- Lines 1–19. Load the adjacent router and enumerate top-level skills and rules. [runpy](https://docs.python.org/3/library/runpy.html), [path](https://docs.python.org/3/library/pathlib.html).
- Lines 20–46. Retain the original discovery projection while reading rule headings for authoring. [yaml](https://pyyaml.org/wiki/PyYAMLDocumentation), [heading](https://spec.commonmark.org/0.31.2/#atx-headings).
- Lines 47–66. Load validation code only from the installed tool. Validate shared data and ignore negative-only assertions when counting coverage. [runpy](https://docs.python.org/3/library/runpy.html), [json](https://docs.python.org/3/library/json.html), [trigger](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 67–81. Propagate child errors and reject empty discovery. [spawn](https://nodejs.org/api/child_process.html), [json](https://docs.python.org/3/library/json.html).
- Lines 82–118. Preserve how heading, quote and fence boundaries affect the introduction heuristic. [fences](https://spec.commonmark.org/0.31.2/#fenced-code-blocks), [heading](https://spec.commonmark.org/0.31.2/#atx-headings).

### tests/authoring-audit.test.mjs

- Lines 1–26. Build isolated temporary catalogs and check process results. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 27–69. Exercise graph cycles, repeated dependencies and unknown targets. [graph](https://docs.python.org/3/library/graphlib.html), [yaml](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 70–107. Check advisory severity, incomplete reads and large reports. [spawn](https://nodejs.org/api/child_process.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 108–124. Prove that two prompts for one skill count once and a negative-only target stays uncovered. [trigger](https://agentskills.io/skill-creation/optimizing-descriptions), [eval](https://agentskills.io/skill-creation/evaluating-skills).
- Lines 125–150. Test invalid matrix data, external code isolation and heading fallback. [runpy](https://docs.python.org/3/library/runpy.html), [heading](https://spec.commonmark.org/0.31.2/#atx-headings), [skills](https://agentskills.io/specification).

### tests/routing-matrix.test.mjs

- Lines 1–19. Compare positive targets to the installed top-level skills. The always-selected operating system skill uses membership. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [agents](https://agentskills.io/client-implementation/adding-skills-support).
- Lines 20–37. Run the actual evaluator and check every result in order. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [spawn](https://nodejs.org/api/child_process.html).
- Lines 38–46. Exercise rule selection independently from skill discovery. [internal](https://github.com/vercel-labs/skills/blob/main/docs/creating-skills.md), [trigger](https://agentskills.io/skill-creation/optimizing-descriptions).

### rules/internal-skill-discovery.md

- Lines 1–20. Describe the discovery question and client-dependent metadata. [skills](https://agentskills.io/specification), [internal](https://github.com/vercel-labs/skills/blob/main/docs/creating-skills.md).
- Lines 21–32. Use string metadata. Checked the 1.11.0 package documentation for opt-in behavior. [internal](https://github.com/vercel-labs/skills/blob/main/docs/creating-skills.md), [skills](https://agentskills.io/specification).
- Lines 33–46. Distinguish client menus from the local routing result. [claude](https://code.claude.com/docs/en/skills), [agents](https://agentskills.io/client-implementation/adding-skills-support).

### rules/eval-mock-mode-discipline.md

- Lines 1–18. Route mock evaluation questions to the fixture discipline. [mock](https://nodejs.org/api/test.html#mocking), [eval](https://agentskills.io/skill-creation/evaluating-skills).
- Lines 19–32. Separate the provider mocks, stdio integration and routing tests. [install](https://docs.npmjs.com/cli/v11/commands/npm-ci), [stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), [mock](https://nodejs.org/api/test.html#mocking).
- Lines 33–42. Require distinct IDs, response fields and meaningful error assertions. [schema](https://json-schema.org/understanding-json-schema/reference/object), [arrays](https://json-schema.org/understanding-json-schema/reference/array), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 43–47. Limit evidence to trusted fixtures and local behavior. [vm](https://nodejs.org/api/vm.html), [mock](https://nodejs.org/api/test.html#mocking).

### bin/check-package-closure.mjs

- Lines 91–100. Compare the nine added paths in the extracted archive. [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).

### package.json

- Lines 61–61. Register all four new test files alongside the existing authoring suite. [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 146–148. Publish the command and both evaluation inputs. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json), [pack](https://docs.npmjs.com/cli/v11/commands/npm-pack).

## External boundary

The catalog determines which skill ID belongs to each prompt. External references inform case selection, formats and verification. These checks cannot establish hosted activation, the quality of generated work or provider availability.
