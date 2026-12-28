---
name: "angular"
priority: 2
pack: "angular"
triggers:
  - "angular"
  - "nx"
  - "monorepo"
  - "rxjs"
  - "observable"
  - "spartan"
  - "spartan ui"
paths:
  - "stack:angular-nx"
last_reviewed: 2026-09-26
superseded_by: null
---

# Angular maintenance and migration

Use this reference for explicitly authorized maintenance of an existing Angular codebase. The [canonical frontend stack](frontend-stack.md) governs new Emdash surfaces.

- Check the installed Angular, Node, TypeScript and RxJS versions against the [compatibility table](https://angular.dev/reference/versions).
- Record users, routes, server rendering and test coverage before changing dependencies. Keep unrelated upgrades separate.

## Stack + Nx Monorepo

- For existing Nx workspaces, verify the Angular plugin, executor and Nx version matrix. Run affected targets with the locked toolchain.
- Preserve working module, form, translation and change detection boundaries unless the authorized change explicitly migrates them.
- Keep existing workspaces intact. Never scaffold Angular. Never add Spartan UI. Never introduce a second framework application.

## HTTP and RxJS

- Keep the existing HttpClient contract. Multiple subscriptions to a cold request can send it repeatedly.
- Validate response data at runtime. Use cancellation for superseded searches. A cancelled request may already have changed server state.
- Limit retries to safe operations with bounded backoff. Reconcile unknown write outcomes before replay.

## Stream lifetime

- Tie subscriptions to the consuming view with the async pipe or a supported `takeUntilDestroyed` call.
- Exercise teardown on navigation, reconnect limits, late responses, empty results and error recovery. Verify polling stops without a consumer.

## Legacy UI and migration

- Inventory existing PrimeNG, Spartan and CDK behavior. Repair regressions in place within the approved scope.
- For migration, map route guards, lazy loading, deep links, pending edits, keyboard focus and permission boundaries to the shared React design.
- Test equivalent journeys before a coordinated cutover. Preserve rollback and remove obsolete dependencies only after checking all consumers.
- Use [Angular Nx examples](../reference/angular-nx-monorepo.md) and [RxJS examples](../reference/rxjs-first-angular.md) only for explicitly authorized legacy maintenance. The current [stack selector](stack-selector.md) controls new work.
