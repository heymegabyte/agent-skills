# Project architecture

Use the [loop overview](./README.md) for file ownership. Keep open work in `BACKLOG.md` once created.

## Map the primary journey

- Record the product goal, entry point, primary actor and observable end state.
- Trace each action through the UI, API, state transition and durable store. Cite repository paths and tests.
- Record the current framework and build command from actual manifests. For new shared UI use React 19, Vite and `@theme.tools/ui`.
- Identify the canonical shared dependency and owner of each reusable capability.

## Map operational boundaries

- Locate account and tenant checks, input schemas, storage ownership, queues, external effects and rollback points.
- Mark fixture boundaries and which observations require a real authorized environment.
- Identify feature flags, migrations, health checks and deployment authority from checked-in configuration.
- Link decision records and record the revision and date of the latest verification. Mark unverified assumptions explicitly.
