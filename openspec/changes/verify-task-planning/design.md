## Planning and execution

The full graph is an editable planning example. The quorum emits its own advisory array. Neither authorizes launches, deployments or public announcements.

### templates/task-graph.json

- Lines 1–12 declare a [schema](https://json-schema.org/understanding-json-schema/reference/schema), a [reserved example domain](https://www.rfc-editor.org/rfc/rfc2606) and a 90-minute [longest path](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.dag.dag_longest_path.html) using illustrative estimates.
- Lines 13–31 establish local build checks, [Wrangler dry run](https://developers.cloudflare.com/workers/wrangler/commands/workers/) and [flag defaults](https://openfeature.dev/specification/sections/flag-evaluation/). No deployment precedes the tested candidate.
- Lines 32–48 use [React TSX](https://react.dev/learn/typescript) and six [viewports](https://playwright.dev/docs/emulation) from the repository visual inspection loop.
- Lines 49–65 verify [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/) with both old and new local data.
- Lines 66–78 cover [Better Auth journeys](https://www.better-auth.com/docs/basic-usage) for new applications and preserve existing provider requirements.
- Lines 79–91 require the API to enforce [Hono validation](https://hono.dev/docs/guides/validation) and preserve stored data on invalid input.
- Lines 92–104 verify [subscription state](https://docs.stripe.com/billing/subscriptions/webhooks) and [duplicate webhook delivery](https://docs.stripe.com/webhooks) with synthetic users.
- Lines 105–117 check [canonical sitemap entries](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) and the local SEO threshold.
- Lines 118–130 run [isolated browser journeys](https://playwright.dev/docs/best-practices) after billing, metadata and polish. Test the release candidate before deployment.
- Lines 131–147 include [motion preferences](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) and [accessible error recovery](https://www.w3.org/TR/WCAG22/).
- Lines 148–165 verify live state after [targeted cache purge](https://developers.cloudflare.com/cache/how-to/purge-cache/) under existing authority.
- Lines 166–223 list [prerequisite edges](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) that must exactly match the node declarations.
- Lines 224–248 show [earliest generations](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.dag.topological_generations.html), empty ownership slots and zero progress. Queue time and resource contention can lengthen the estimate.

### bin/multi-swarm-orchestrator.ts

- Lines 1–59 describe the advisory manifest and strategy catalog. These are plans, not receipts from [working trees](https://git-scm.com/docs/git-worktree) or live providers.
- Lines 60–97 use [generic constraints](https://www.typescriptlang.org/docs/handbook/2/generics.html) and [dependency-ready ordering](https://docs.python.org/3/library/graphlib.html) with explicit missing, duplicate and cycle checks.
- Lines 98–123 reject colliding [ports](https://nodejs.org/api/net.html) and worktree slots within a wave. Copy the owned-file array to prevent [shared mutable references](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).
- Lines 124–156 align browser targets with the visual review loop. Check the public advisory output using the [Node test runner](https://nodejs.org/api/test.html).

### schemas/task-graph.schema.json

- Lines 1–57 constrain a planning envelope and project fields. An optional draft timestamp value uses [conditional date validation](https://json-schema.org/understanding-json-schema/reference/conditionals).
- Lines 58–121 constrain edges, [unique arrays](https://json-schema.org/draft/2020-12/json-schema-validation), named waves and empty owner slots.
- Lines 122–164 check planning totals and identifier forms. Validate the example with an independent [Draft 2020-12 implementation](https://python-jsonschema.readthedocs.io/en/stable/validate/).
- Lines 165–236 close the task [object shape](https://json-schema.org/understanding-json-schema/reference/object) and constrain pending tasks and [skill references](https://agentskills.io/specification).

### bin/check-task-graph.ts

- Lines 1–32 describe the checked subset and restrict outputs to [relative paths](https://nodejs.org/api/path.html).
- Lines 33–63 resolve skill entrypoints and reuse ownership checks. In a finite [acyclic graph](https://docs.python.org/3/library/graphlib.html), requiring a single final sink means every task feeds release.
- Lines 64–96 compare the wave sets, totals and [critical path](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.dag.dag_longest_path.html). The [TypeScript command](https://nodejs.org/api/typescript.html) runs from the checkout or unpacked archive.

### tests/task-planning.test.ts

- Lines 1–45 reproduce premature testing, duplicate work, lease conflicts, aliasing and documentation-only deployment flags.
- Lines 46–105 exercise invalid snapshots, disconnected work, output collisions and exit codes with [Node tests](https://nodejs.org/api/test.html).

## Limits

The checker validates declared dependencies and the sample test verifies its billing requirement. It cannot infer undeclared business dependencies in other products. A port number does not reserve a socket. The coordinator owns real resource allocation and live verification.
