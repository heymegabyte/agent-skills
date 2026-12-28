# Repository Map

Maintain `REPO_MAP.md` in the target repository. Replace these sample rows with observed paths. Refresh the map after changes to routes, integrations or deployment ownership.

## Project Overview

| Field | Evidence |
|---|---|
| Project and scope | [Repository, project owner and approved domain] |
| Source | [Full commit, branch and local differences] |
| Runtime | [Entry point, compatibility date and configuration path] |
| Live release | [Observed revision, environment and observation time or unknown] |

## Directory Structure

```text
project-root/
├── AGENTS.md              # Project instructions
├── openspec/              # Requirements and changes
├── src/
│   ├── index.ts           # Hono application entry point
│   ├── web/               # React route composition
│   ├── routes/            # API handlers and access checks
│   └── db/                # Drizzle schema and migration history
├── public/                # Static assets
├── tests/                 # Unit, integration and browser suites
├── docs/adr/              # Decision records
├── wrangler.toml          # Worker configuration
└── package.json           # Local build and test commands
```

## Route Map

Record the method, mounted path, implementation, audience and acceptance test. Check routes through direct requests as well as in-app navigation.

| Method | Path | Example handler | Access and evidence |
|---|---|---|---|
| GET | `/` | React home route | Public, expected content and canonical URL |
| GET | `/api/health` | Worker entry | Public, JSON without secrets or caching |
| POST | `/api/contact` | Contact handler | Validate input and anti-abuse token, test rejection |
| POST | `/api/billing/webhook` | Billing handler | Verify signed raw body and safe replay |
| GET | `/admin` | Admin route | Enforce role and tenant on protected data |

## Data Model

List each entity, owning tenant, keys, relationships, retention requirements and migration path. Trace one read and write from authorization to storage. Record which safeguards prevent cross-tenant access.

## Key Dependencies

Record resolved versions and ownership from the manifest and lockfile. Identify shared packages such as `@theme.tools/ui`, app-specific code and generated sources. Link to the consumer tests that cover each boundary.

## External Services

| Service example | Purpose | Verification |
|---|---|---|
| Cloudflare Workers and D1 | Compute and persistence | Check actual binding and database scope |
| Better Auth | Sessions | Check expiry, revocation and tenant membership |
| Stripe | Billing | Exercise test events and duplicate delivery |
| Amazon SES | Transactional messages | Verify a test sink and failed delivery |
| PostHog and Sentry | Product and error signals | Verify consent, redaction and controlled events |

## Environment Variables

Record binding names, types, owners and required environments. Distinguish resources like `DB` from plain variables and secrets. Keep all values and private dashboard URLs out of the map.

## Architecture Decisions

Link each applicable decision record, its status and any successor. Include the source revision for high-impact claims.

## Known Limitations

Record the measured constraint, applicable plan, date, source and mitigation. Check current service limits before adopting an example capacity estimate.

## Development Commands

Copy verified commands from the project. Include prerequisites, working directory, expected output and side effects for setup, local development, testing, build and migration rehearsal.

Keep production release commands in the approved runbook. Link the deployment owner, recovery procedure and evidence for the last verified release.
