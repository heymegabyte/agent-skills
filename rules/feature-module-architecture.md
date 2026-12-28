---
last_reviewed: 2026-12-21
superseded_by: null
name: "feature-module-architecture"
priority: 2
pack: "backend"
triggers:
  - "feature module"
  - "scaffold a product capability"
  - "register a feature manifest"
---

# Feature Module Architecture

Organize a product capability around a **feature module**. Keep reusable services, controls and schemas in the appropriate `@theme.tools/*` package. The consuming project owns its routes, bindings and composition.

## Folder shape (`libs/features/<slug>/`)

```
libs/features/<slug>/
├── manifest.ts          # 7 required fields (see below)
├── schemas.ts           # Zod: request / response / config
├── service.ts           # business logic
├── handlers.ts          # Hono route handlers (mount via app.route())
├── README.md            # what it does, flag key, rollout defaults, safe disabled behavior
└── __tests__/           # Vitest unit tests
```

E2E specs live separately at `e2e/<slug>/` (or `apps/<app>/e2e/<slug>/` in monorepos).

Keep shared middleware thin. Put capability-specific decisions in the feature service and test them independently of the HTTP adapter.

## 7 required manifest fields

Every `manifest.ts` exports a `FeatureManifest` object with ALL of:

- `slug` — snake_case ≤32 chars, matches D1 `feature_flags.key`
- `name` — human display name
- `description` — one-sentence explanation of what the feature does
- `flagKey` — the D1 feature flag key that gates it
- `owner` — email address of the team member responsible for promotion
- `stage` — `experimental | beta | stable | deprecated | killswitch`
- `createdAt` — ISO date string

Validate every field at build time. Check the key against the migration, enforce uniqueness and reject invalid dates or stages.

## When to create a module (auto-fire)

Create a new `libs/features/<slug>/` module when the work:

- Adds a new user-visible capability (not a bug fix or internal refactor)
- Adds new API routes that didn't exist before
- Adds a new UI surface that a user can interact with
- Has a meaningful rollout risk (should ship behind a flag)

Extending an existing module: grep `libs/features/*/manifest.ts` first. Add to the colocated files rather than scatter.

## Feature flag requirement

Every module ships with `enabled=0, rollout_percent=0, stage='experimental'`. No exceptions.

- D1 migration seed row in `migrations/XXXX_feature_flags.sql`
- Server guard: `if (!await isFlagOn(env, slug, user, anonId)) return 404` — never 403
- UI guard: `if (!useFeatureFlag(slug)) return null`
- Verify the key appears in `/admin/feature-flags`. Test an authorized override and confirm unrelated tenants remain disabled.
- `risk_notes` field: one sentence describing what breaks when disabled

Check authorization independently for each request, including direct API calls with the UI hidden. Keep feature rollout separate from permissions.

See `feature-flags` for full promotion lifecycle (experimental → beta → stable → deprecated → killswitch).

## Drift-detection script

```bash
npm run validate:features        # local
```

Inspect the package scripts first. Run the installed validator before push and deployment. Verify coverage with a failing fixture and add missing checks for these cases.

- Module folder exists but `manifest.ts` is missing or has <7 fields
- API handler references a slug with no D1 seed row
- Feature flag in D1 seeds has no `e2e/<slug>/` directory
- Sentry/PostHog events fired without `featureSlug` tag
- Zod schemas duplicated outside the module's `schemas.ts`
- `e2e/FEATURES.md` row missing for any manifest

Fix drift before landing — never defer to a follow-up PR.

## Architecture scan (before every new feature)

1. `npm run validate:features` — confirm no existing drift
2. `grep -r "slug" libs/features/*/manifest.ts` — check if capability extends an existing module
3. Grep `src/routes/` for partial implementations that should be colocated
4. For a new module, use `npm run gen:feature -- --slug <name>` where installed or follow the existing project layout.
5. Define handlers on the child router before mounting via `app.route('/api/<slug>', module.handlers)`. Exercise the full URL with rollout off and on.
