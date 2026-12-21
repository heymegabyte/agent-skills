# Maintaining an existing Angular and Nx workspace

Use this guide only for explicitly authorized Angular maintenance. New Emdash surfaces use React 19, Vite and `@theme.tools/ui`. Keep one framework per surface. The examples below assume an existing Angular CLI and Nx installation.

## Identify the workspace

- Read the package manager declaration, lockfile, Node pin and workspace configuration. Check [Angular compatibility](https://angular.dev/reference/versions) and the [Nx matrix](https://nx.dev/docs/technologies/angular/guides/angular-nx-version-matrix) for the exact installed releases.
- From the workspace root, use the local binaries. These Bash examples assume a conventional dependency directory. For Plug'n'Play use the repository's script runner.

```bash
NX=./node_modules/.bin/nx
"$NX" report
"$NX" show projects
"$NX" show project "${APP:?Set APP to the existing project name}" --json
```

## CLI tools and generation

- Check `./node_modules/.bin/ng mcp --help` before enabling the [Angular CLI MCP server](https://angular.dev/ai/mcp). Prefer `--read-only` for inspection when supported. Discover tools through the connected client.
- For an authorized change, inspect `"$NX" generate @nx/angular:component --help`. Preview the chosen generator with `--dry-run` and review all proposed changes before writing.

## Application layout

Locate the existing project root and source root in the resolved Nx configuration. This is an illustrative standalone layout. Preserve the workspace's existing paths and public library boundaries.

```text
apps/portal/src/app/
  app.config.ts
  app.routes.ts
  features/bookings/
    bookings.component.ts
    bookings.component.spec.ts
libs/
  data-access/
  feature/
  ui/
  util/
```

## Lazy routing

Keep the application shell mounted around its router outlet. Use the existing component export in place of the example's standalone `BookingsComponent`. Test direct navigation, refresh and back navigation.

```ts
import type { Routes } from '@angular/router';

export const routes: Routes = [{
  path: 'bookings',
  loadComponent: () => import('./features/bookings/bookings.component')
    .then(module => module.BookingsComponent),
}];
```

## Service state

Use a read-only signal for display preferences. In this example the service instance belongs to a component's providers. Let the server authorize every operation independently of the chosen view and route guards.

```ts
import { Injectable, signal } from '@angular/core';

@Injectable()
export class ViewPreference {
  private readonly selected = signal<'list' | 'grid'>('list');
  readonly view = this.selected.asReadonly();

  select(view: 'list' | 'grid'): void {
    this.selected.set(view);
  }
}
```

## Functional HTTP interceptors

Merge providers into the existing application configuration. Keep the established authentication and tenant checks. This example adds a client marker only to relative API paths. Scope any credentials to approved origins.

```ts
import type { ApplicationConfig } from '@angular/core';
import { provideHttpClient, withInterceptors, type HttpInterceptorFn } from '@angular/common/http';

const clientMarker: HttpInterceptorFn = (request, next) =>
  next(request.url.startsWith('/api/')
    ? request.clone({ setHeaders: { 'X-Client': 'portal' } })
    : request);

export const config: ApplicationConfig = {
  providers: [provideHttpClient(withInterceptors([clientMarker]))],
};
```

## Build and test

Run the configured targets found above. The commands assume a production configuration and a separate E2E project. Check the actual executor and test runner first.

```bash
"$NX" run "$APP:test"
"$NX" run "$APP:build:production"
"$NX" run "${E2E_PROJECT:?Set the existing E2E project name}:e2e"
"$NX" affected -t test build --base="${BASE_SHA:?Set a verified baseline}" --head=HEAD
```

- The affected run compares committed revisions. Run the named targets for local edits. Exercise the affected route, keyboard access, error states and tenant isolation.

## Migration sequence

1. Get a passing baseline and a recoverable snapshot. Check the [Angular update guide](https://angular.dev/update-guide) for each major boundary. Handle module conversion separately.
2. For Nx-managed updates, select an exact compatible release. Run `"$NX" migrate "nx@${NEXT_VERSION:?Set the approved version}"`. Review dependency changes and any generated migrations.
3. Install with the workspace package manager. If migrations were generated, run `"$NX" migrate --run-migrations`. Avoid applying the same migrations again through another CLI.
4. Review the diff, lockfile and [project graph](https://nx.dev/docs/features/explore-graph). Repeat the named checks before crossing the next major boundary. Restore the snapshot if the migration cannot be verified.
