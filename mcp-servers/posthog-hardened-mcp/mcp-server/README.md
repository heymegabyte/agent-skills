# posthog-hardened-mcp

<!-- generated:mcp-catalog -->

The checked-in stdio server advertises the following tools in this order.
The [source](src/index.ts) determines availability. This list does not establish a live provider connection.

The names match the [local pruning policy](../.mcp-prune-rules.json).

## Build and connect

In this directory run `npm install --ignore-scripts` and `npm run build`.
Configure the client for stdio with `node` and the absolute path to `dist/index.js` as its argument.
Review the provider configuration in [the entry point](src/index.ts) before connecting.

Set `POSTHOG_HOST` to your [instance origin](https://posthog.com/docs/api). The default is `https://us.posthog.com`.
Configure `POSTHOG_PROJECT_ID` and `POSTHOG_ENVIRONMENT_ID` for your instance.

## Tools (13)

- `environments_dashboards_list` — GET /api/environments/{environment_id}/dashboards/ — list dashboards with optional fuzzy search.
- `environments_events_list` — GET /api/environments/{environment_id}/events/ — list events (legacy; prefer query for aggregations).
- `environments_insights_list` — GET /api/environments/{environment_id}/insights/ — list insights.
- `environments_insights_create` — POST /api/environments/{environment_id}/insights/ — create a new insight.
- `environments_persons_list` — GET /api/environments/{environment_id}/persons/ — list persons.
- `environments_query_create` — POST /api/environments/{environment_id}/query/ — run a HogQL or other query.
- `cohorts_create` — POST /api/projects/{project_id}/cohorts/ — create a cohort.
- `experiments_list` — GET /api/projects/{project_id}/experiments/ — list experiments.
- `experiments_create` — POST /api/projects/{project_id}/experiments/ — create an experiment.
- `feature_flags_list` — GET /api/projects/{project_id}/feature_flags/ — list feature flags.
- `feature_flags_create` — POST /api/projects/{project_id}/feature_flags/ — create a feature flag.
- `feature_flags_retrieve` — GET /api/projects/{project_id}/feature_flags/{id}/ — get a feature flag by ID.
- `feature_flags_update` — PUT /api/projects/{project_id}/feature_flags/{id}/ — update a feature flag.

## Local verification

From the repository root run `node bin/validate-mcp-tools.mjs --server=posthog-hardened-mcp` after installing the root development dependencies.
Run `npm run check:mcp-catalog` to verify all inventories. Regenerate this page with `npm run generate:mcp-catalog`.
