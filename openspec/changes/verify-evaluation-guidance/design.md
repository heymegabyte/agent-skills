# Grade recorded outputs and test routing independently

The catalog ships a Python router evaluator. Its pass status describes routing behavior. A separate consumer example scores recorded model outputs with Zod 4 and a shared 0–5 rubric.

## Section research

### 07-quality-and-verification/llm-evals.md

- Lines 1–29. Retain routing triggers and describe the executable grader. [Description](https://agentskills.io/specification). Separate offline prompt routing from general model evaluation and runtime tests. [route](https://agentskills.io/skill-creation/optimizing-descriptions), [evals](https://agentskills.io/skill-creation/evaluating-skills), [cases](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents).
- Lines 30–42. Use pinned fixture identity, independent reviews and a consumer workspace for Node execution. [criteria](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests), [quality](https://platform.openai.com/docs/guides/evaluation-best-practices), [node](https://nodejs.org/docs/latest-v24.x/api/typescript.html).
- Lines 43–65. Validate fixture arrays, strict inputs, anchored dimensions and nonempty expected checks. [zod](https://zod.dev/api), [migrate](https://zod.dev/v4/changelog).
- Lines 66–77. Separate unscored failures from fully scored results and reject extra response fields. [zod](https://zod.dev/api), [structured](https://platform.claude.com/docs/en/build-with-claude/structured-outputs).
- Lines 78–102. Parse structured copy, check required values and count English sentences before any review. [seg](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter), [match](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/test), [zod](https://zod.dev/api).
- Lines 103–131. Require a bijection of cases to samples, exact score keys and independent threshold checks. [cases](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), [quality](https://platform.openai.com/docs/guides/evaluation-best-practices), [index](https://www.typescriptlang.org/tsconfig/noUncheckedIndexedAccess.html).
- Lines 132–146. Handle the strict regression boundary. Check embedding pairs before normalizing the dot product. [gte](https://vitest.dev/api/expect.html), [embed](https://developers.cloudflare.com/workers-ai/models/bge-base-en-v1.5/), [cosine](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.pairwise.cosine_similarity.html), [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 147–163. Exercise both sides of the grading decision using synthetic labels outside the dependency directory. [node](https://nodejs.org/docs/latest-v24.x/api/typescript.html), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 164–171. Calibrate similarity and independent grading with human judgment. Keep failures distinct from missing evidence. [judge](https://arxiv.org/abs/2303.16634), [bias](https://arxiv.org/abs/2306.05685), [classification](https://www.promptfoo.dev/docs/configuration/expected-outputs/model-graded/llm-rubric/), [cases](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents).
- Lines 172–180. Use numeric score comparisons, stable baseline snapshots and single-writer append records. Estimate cost from measured usage. [snapshot](https://vitest.dev/guide/snapshot.html), [gte](https://vitest.dev/api/expect.html), [ndjson](https://github.com/ndjson/ndjson-spec), [cost](https://developers.cloudflare.com/workers-ai/platform/pricing/), [price](https://platform.claude.com/docs/en/about-claude/pricing).

### rules/evals.md

- Lines 1–24. Refresh the release description and date. Keep the existing triggers and clarify which checks measure routing, output quality or behavior. [route](https://agentskills.io/skill-creation/optimizing-descriptions), [evals](https://agentskills.io/skill-creation/evaluating-skills), [cases](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents).
- Lines 25–32. Specify one 0–5 scoring contract and require structured records with provenance. [quality](https://platform.openai.com/docs/guides/evaluation-best-practices), [zod](https://zod.dev/api), [ndjson](https://github.com/ndjson/ndjson-spec).
- Lines 33–40. Select task-specific criteria and match generated output to observable outcomes. [criteria](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests), [cases](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents).
- Lines 41–46. Use deterministic checks first and measure reviewer bias against human labels. [promptfoo](https://www.promptfoo.dev/docs/configuration/expected-outputs/deterministic/), [judge](https://arxiv.org/abs/2303.16634), [bias](https://arxiv.org/abs/2306.05685).
- Lines 47–53. Compare like scenarios with explicit floors, mandatory evidence and consistent release gates. [quality](https://platform.openai.com/docs/guides/evaluation-best-practices), [cases](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), [cost](https://developers.cloudflare.com/workers-ai/platform/pricing/).

### commands/run-evals.md

- Lines 1–17. Describe both command paths in metadata. [Command metadata](https://code.claude.com/docs/en/skills). Distinguish project options from the zero-argument router command. Require observable routing results. [route](https://agentskills.io/skill-creation/optimizing-descriptions), [cli](https://docs.npmjs.com/cli/v11/commands/npm-run).
- Lines 18–24. Confirm consumer scripts before invoking them. Bind filtered subsets to a reviewed baseline. [cli](https://docs.npmjs.com/cli/v11/commands/npm-run), [quality](https://platform.openai.com/docs/guides/evaluation-best-practices).
- Lines 25–32. Keep the score scale, inclusion rules and calibrated semantic checks consistent. [classification](https://www.promptfoo.dev/docs/configuration/expected-outputs/model-graded/llm-rubric/), [cosine](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.pairwise.cosine_similarity.html), [bias](https://arxiv.org/abs/2306.05685).
- Lines 33–39. Reconcile actual output counts and preserve failed records and nonzero status. [ndjson](https://github.com/ndjson/ndjson-spec), [json](https://jsonlines.org/), [nodefs](https://nodejs.org/docs/latest-v24.x/api/fs.html).

### template/evals/golden-test.json

- Lines 1–15. Define synthetic structured copy and match headline constraints to the prompt. [structured](https://platform.claude.com/docs/en/build-with-claude/structured-outputs), [zod](https://zod.dev/api).
- Lines 16–28. Align copy anchors, score floors and tags with the reviewed fixture. [criteria](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests), [quality](https://platform.openai.com/docs/guides/evaluation-best-practices).
- Lines 29–52. Check all required amounts, dates and sentence counts. Label the reported average as approximate. [promptfoo](https://www.promptfoo.dev/docs/configuration/expected-outputs/deterministic/), [seg](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter).
- Lines 53–64. Require factual context, grounded claims and concrete rubric anchors. [criteria](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests), [judge](https://arxiv.org/abs/2303.16634).
- Lines 65–76. Use a JavaScript word boundary around the age. Replace unsupported bare inline modifiers. [regex](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Modifier), [match](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/test).
- Lines 77–89. Preserve direct grounding and concision checks without implying live provider coverage. [quality](https://platform.openai.com/docs/guides/evaluation-best-practices), [cases](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents).

### tests/evaluation-guidance.test.mjs

- Lines 1–25. Load the published TypeScript block with the consumer Zod module and synthetic independent labels. [mr](https://nodejs.org/api/module.html), [node](https://nodejs.org/docs/latest-v24.x/api/typescript.html), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 26–35. Catch documentation drift and compile every template regular expression. [match](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/test), [regex](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Modifier), [cli](https://docs.npmjs.com/cli/v11/commands/npm-run).
- Lines 36–46. Exercise all golden cases and reject empty, duplicate, missing or unrelated rows. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [cases](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents).
- Lines 47–59. Reject malformed hero copy, inaccurate summaries and age substring matches before scoring. [seg](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter), [match](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/test), [structured](https://platform.claude.com/docs/en/build-with-claude/structured-outputs).
- Lines 60–78. Exercise invalid scores, missing dimensions and the exact 0.5 regression boundary. [zod](https://zod.dev/api), [gte](https://vitest.dev/api/expect.html), [quality](https://platform.openai.com/docs/guides/evaluation-best-practices).
- Lines 79–85. Check the sign of cosine similarity and reject invalid embedding vectors. [embed](https://developers.cloudflare.com/workers-ai/models/bge-base-en-v1.5/), [cosine](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.pairwise.cosine_similarity.html), [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).

### openspec/changes/reserve-actions-for-manual-parallel-commands/verify.mjs

- Lines 1–16. Preserve repository-relative reads and manual event, policy and pilot evidence assertions. [url](https://nodejs.org/api/url.html), [action](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), [assert](https://nodejs.org/api/assert.html).
- Lines 17–23. Keep the visual snapshot controls, require the actual Python command and verify a strict drop greater than 0.5 in prose and code. [snap](https://playwright.dev/docs/test-cli), [strict](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Less_than), [gte](https://vitest.dev/api/expect.html), [route](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 24–40. Preserve independent checks for release integrity, offline fixtures and deployment guidance. [git](https://git-scm.com/docs/git-verify-commit), [audit](https://docs.npmjs.com/cli/v11/commands/npm-audit), [mcp](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [action](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).
- Lines 41–46. Require each marker and reject instructions that silently reinstate automatic workflows. [assert](https://nodejs.org/api/assert.html), [action](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).

### openspec/changes/verify-manual-guidance/verify.mjs

- Lines 1–11. Use a temporary verifier copy and a fixed base URL for the checkout. [temp](https://nodejs.org/api/fs.html), [url](https://nodejs.org/api/url.html).
- Lines 12–22. Remove one requirement at a time including the command, threshold description and executable comparator. Keep the unchanged control. [strict](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Less_than), [snap](https://playwright.dev/docs/test-cli), [assert](https://nodejs.org/api/assert.html).
- Lines 23–32. Reject child process errors and require the expected message and status before recording successful controls. Remove test files on exit. [child](https://nodejs.org/api/child_process.html), [assert](https://nodejs.org/api/assert.html), [temp](https://nodejs.org/api/fs.html).

## External boundary

Synthetic outputs verify score arithmetic and control flow. They cannot establish product accuracy, human agreement or service cost. Consumers must provide their own verified recordings, calibrated reviewers and baseline data.
