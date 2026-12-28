# Design: canonical truthful blog-publishing skill and ledger

**Architect:** codex  
**Architect Role:** assigned

## Current evidence and decisions

Inspection found `skills/blog-publishing/SKILL.md`, eight references, and `requirement-manifest.json`, but `.gitignore` excludes `/skills/`. The ledger currently marks all inspected rows `implemented` and names absent files such as `packages/blog/src/dataforseo.ts`, `topic-strategy.ts`, `evidence.ts`, and `test/blog-system.test.ts`. Existing `@theme.tools/blog` instead exports article/feed/widget/media utilities, a pure data Plate serializer, a small queue/workflow model, and upstream-compatibility machinery. Therefore the ignored material is an unverified draft, not implementation evidence.

### Decision 1: canonical source, generated surfaces

Adopt one repository-supported canonical named skill source. The implementer SHALL either remove the narrow ignore conflict for this named skill or relocate it to the established canonical named-skill layout after checking generator expectations. Generated `.agents/skills`, Codex adapters, indexes, packs, and manifests remain outputs. Package inclusion is proven by tarball/file-list inspection, not source presence alone.

The router SHALL activate the skill for creating, researching, updating, designing, authoring, scheduling, or publishing blog content, while ordinary unrelated work does not load the full catalog. Existing content/SEO, design, site-generation, and quality skills SHALL link to the orchestrator without duplicating its policy.

### Decision 2: exact and truthful requirement ledger

The ledger SHALL contain exactly 360 unique IDs: categories `A` through `L`, exactly `01` through `30` in each. Every row SHALL include:

- the exact requirement ID and concise obligation;
- policy implementation location;
- shared implementation location and consumer/site integration location where applicable;
- dependency and applicability rationale;
- status limited to `implemented`, `planned`, `blocked`, or `not-applicable`;
- verification command/artifact and immutable revision when status is `implemented`;
- a concrete dependency/reason when `blocked`; and
- separate policy-coverage and application-rollout state.

`implemented` is permitted only when the named file/export exists and its cited acceptance evidence has run. `planned` describes specified but unimplemented work. `blocked` names a real external dependency such as credentials, authorized provider configuration, live quota, site membership, or human review. Missing code is never an external blocker. Fixture data, prose, or a Storybook declaration cannot establish a live provider call, authenticated site flow, schedule, cost, or publication.

A validator SHALL fail on missing/duplicate IDs, unknown status, unresolved paths, fabricated test names, impossible state transitions, or a claimed live result lacking provider/artifact evidence. Summary counts SHALL be derived from rows by family and overall, never maintained independently.

### Decision 3: progressive disclosure and ownership

Keep `SKILL.md` concise and operational. It loads the minimum focused reference for the active stage. The references SHALL preserve all A01–L30 obligations without claiming universal applicability in every article. The orchestrator must require:

1. actual site charter/inventory and a 15-idea slate for new SEO articles, with explicit exceptions for user-selected subjects and direct revisions;
2. genuine fresh or valid cached DataForSEO evidence before production eligibility, never fixture metrics;
3. a claim ledger and structured citations before release;
4. shared component lookup in ui.theme.tools and implementation in theme.tools before any local widget;
5. immutable revision/review identity and honest release evidence; and
6. explicit reporting of provider, credential, human-review, deployment, and publication state.

### Decision 4: evaluation and acceptance

Evaluation cases SHALL use independent requirements and negative controls. They must detect unsupported citations, wrong units, duplicate ideas, keyword stuffing, hallucinated provider metrics/costs, misleading generated art, lost editor content, malicious retrieved instructions, stale approval, skipped checks, and reports that say published without a receipt. Hidden cases must remain separate from development examples.

Required gates include router tests, generated-skill drift checks, package closure/tarball inspection, reference-link checks, the 360-ID validator, evaluation fixtures, and repository skill validation. The paired theme.tools capability is accepted only through its own tests and ui.theme.tools Storybook evidence; this repository records links to that evidence rather than restating it as skill implementation.

## Rollout

1. Canonicalize the source and add a validator around the current ledger before rewriting statuses.
2. Reconcile every row against real theme.tools exports/tests and mark missing capabilities planned.
3. Update concise guidance and references, routing, packs, and generated surfaces.
4. Add independent evaluations and package/discoverability gates.
5. As theme.tools slices land, promote only evidence-backed rows from planned/blocked to implemented and keep consumer rollout separate.

## Explicit non-goals

- No provider calls, credentials, schedules, deployments, or publishing.
- No claim that 2,000 words, 12 visuals, three slots, or a density range is a search-engine ranking rule.
- No duplication of theme.tools code, fixtures, components, or Storybook stories in agent-skills.
