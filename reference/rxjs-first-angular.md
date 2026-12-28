# RxJS streams in existing Angular applications

Use this guide only for authorized legacy maintenance. New Emdash surfaces use React 19, Vite and `@theme.tools/ui`. The example assumes Angular standalone components, RxJS 7.8, Zod 4 and a configured `HttpClient`.

## Page-owned feed

The page provides the service and creates one signal in an injection context. [Angular subscribes immediately](https://angular.dev/ecosystem/rxjs-interop) and releases that subscription when the page is destroyed.

```ts
import { Component, Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  Subject, catchError, defer, map, of, repeat, retry, shareReplay,
  startWith, switchMap, throwError, timer,
} from 'rxjs';
import { z } from 'zod';

const sites = z.array(z.object({ id: z.string().min(1), name: z.string() }));

@Injectable()
export class SiteFeed {
  private readonly http = inject(HttpClient);
  private readonly reload = new Subject<void>();

  readonly state$ = this.reload.pipe(
    startWith(undefined),
    switchMap(() => defer(() => this.http.get<unknown>('/api/sites')).pipe(
      retry({
        count: 2,
        delay: (error, attempt) =>
          error instanceof HttpErrorResponse && [502, 503, 504].includes(error.status)
            ? timer(500 * 2 ** (attempt - 1))
            : throwError(() => error),
      }),
      map(data => ({ kind: 'ready' as const, items: sites.parse(data) })),
      repeat({ delay: 30_000 }),
      catchError(() => of({ kind: 'error' as const })),
      startWith({ kind: 'loading' as const }),
    )),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  refresh(): void {
    this.reload.next();
  }
}

@Component({
  standalone: true,
  providers: [SiteFeed],
  selector: 'app-site-list',
  template: `
    <button type="button" (click)="feed.refresh()">Refresh</button>
    @let state = current();
    @if (state.kind === 'ready') {
      @for (site of state.items; track site.id) {
        <p>{{ site.name }}</p>
      } @empty {
        <p>No sites yet.</p>
      }
    } @else {
      <p role="status">{{ state.kind === 'loading' ? 'Loading…' : 'Refresh failed.' }}</p>
    }
  `,
})
export class SiteList {
  readonly feed = inject(SiteFeed);
  readonly current = toSignal(this.feed.state$, { requireSync: true });
}
```

## Polling lifecycle

- The initial loading value makes `requireSync` valid. Keep that synchronous emission when refactoring. A signal held by a root singleton can keep polling after navigation.
- Repeat after a completed read. Retry only the selected transient statuses twice per read. Parse the response after retry because [HTTP type arguments do not validate data](https://angular.dev/guide/http/making-requests).
- A failed read emits an error state and waits for refresh. Refresh cancels the previous read or timer. The last unsubscribe releases the shared source.
- For browser-only feeds, guard setup during server rendering. To pause while hidden, seed a visibility stream with the current state and switch to `EMPTY` while hidden. Emit a synchronous initial state even when hidden.
- Recreate or reset the feed at every tenant boundary. Clear prior data before fetching the next tenant's rows.

## Server-sent events

- For a browser-only connection, create an `EventSource` inside the subscription. Use a trusted endpoint and choose credentials according to its access policy.
- Parse `event.data` inside a guarded callback and validate the payload before emitting. Close the source on teardown, including malformed payload failures.
- The [browser reconnects automatically](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events) during transient interruptions. Distinguish reconnecting and terminal states. Close the stream before starting fallback polling.

## WebSocket handoff

- Create an RxJS `webSocket` per active session using the configured secure endpoint. Validate incoming frames and wait for the protocol's authenticated ready state before sending application data.
- A clean close can complete the observable. Handle completion and errors separately. Stop the stream on intentional teardown. Start a fallback only for a connection loss that the protocol permits recovering from.
- Reconcile snapshots by stable event ID or cursor. Bound retained history and test a reconnect with duplicate rows. Reset the cursor on tenant change.

## Search and save

- For search, normalize and deduplicate terms. Put a short timer inside the outer `switchMap` to cancel old work immediately. Return an empty result for blank input and handle failures inside each search.
- Use `exhaustMap` when duplicate submissions should be ignored or `concatMap` for ordered writes. Canceling a request cannot guarantee rollback on the server.
- Capture a versioned snapshot before an optimistic edit. Restore only if the failed edit still owns the visible version. Reconcile with the server after a timeout or conflict.

## Verify

- Use [HTTP testing](https://angular.dev/guide/http/testing) to assert request counts, malformed bodies, forbidden responses and explicit recovery. Ensure no pending requests after teardown.
- Use [virtual time](https://rxjs.dev/guide/testing/marble-testing) for backoff, repeat, cancellation and concurrent readers. Test initial hidden state and navigation away with the real component.
