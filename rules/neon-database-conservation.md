---
last_reviewed: 2026-12-14
superseded_by: null
name: neon-database-conservation
description: Use when allocating a Neon database, checking shared branch capacity or choosing a project for a Postgres workload.
pack: "infra"
priority: 2
triggers:
  - "neon"
  - "postgres"
  - "database"
  - "project provisioning"
---

# Neon database conservation

Neon uses **organization → project → branch → database**. Each branch has its own databases and roles. A compute connects to a branch. Record the organization, project, branch and database before provisioning.

## Plan capacity

- Prefer a database per app on an approved shared production branch. Use names that identify the owner, such as `projectsites_listmonk` or `tenant_<id>`.
- **100 databases per production branch is our planning target.** Neon documents [500 databases per branch](https://neon.com/docs/manage/databases). Recheck provider limits and account entitlements before allocation.
- Count existing databases and reserved capacity on the selected branch. At the target, review placement, compute load, connection headroom and recovery requirements before expanding.
- Group only compatible workloads. Use a separate project for a justified boundary such as region, organization, billing, isolation or independent recovery.
- Keep tenants in databases or appropriately isolated rows. Use [branches](https://neon.com/docs/introduction/branching) for preview and recovery. A copy-on-write branch may include every database on the parent.

## Provision and verify

1. Confirm the chosen project region and branch. Check for an existing database and owner before creating anything. Reconcile ambiguous results before retrying.
2. Use an authorized owner and a maintenance connection to a different database. Run [CREATE DATABASE](https://www.postgresql.org/docs/current/sql-createdatabase.html) outside a transaction.
3. Read back the branch, database and owner. Confirm the application reaches the intended database with its assigned role. Keep connection strings out of evidence.
4. Before a branch restore, identify every affected app. Use a separate recovery branch to inspect data when only one database needs repair.

## Historical example

On 2026-06-25 the Listmonk deployment used `projectsites_listmonk` in the shared Listmonk project. Confirm current capacity before placing another workload.

See `[[data-residency-by-default]]`, `[[projectsites-cloudflare-first]]`, `[[vendor-risk-tiering]]`, `[[uuid-version-discipline]]` and `[[listmonk-mail-subdomain-live]]`.
