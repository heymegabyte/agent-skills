---
name: "Empty States and Loading"
version: "2.1.0"
updated: "2026-12-14"
description: "Choose first-use, filtered, pending, failed and populated states. Prevent stale updates and duplicate saves. Verify status announcements and recovery."
---

# Empty states and loading

## Choose the next action from the cause

| Evidence | Message | Action |
| --- | --- | --- |
| Successful first read, can create | No posts yet | Create post |
| Successful filtered read, zero matches | No matching posts | Clear filters and keep the search field available |
| Read-only list | No posts to show | Explain who can publish |
| Inbox cleared | All caught up | No action needed |
| Waiting for feedback | No feedback yet | Explain how feedback arrives |
| Unavailable service | Could not load posts | Retry the same request |

Check permissions before offering actions. A denied request needs its own explanation. Use the failure branch for transport errors and malformed responses. Only a successful empty result can establish that there are no rows.

## Keep only the current result

Use this example for an editable posts list. Pass a reader that checks the HTTP status and validates each row against the application schema before returning an array. A nonempty filter or query sets the second argument to true.

```js
export function listReader(publish) {
  let latest = 0;
  let closed = false;
  async function load(read, filtered = false) {
    if (closed) return;
    const id = ++latest;
    publish({ kind: 'pending', busy: true, message: 'Loading posts', action: null });
    let rows;
    try {
      rows = await read();
      if (!Array.isArray(rows)) throw Error('Expected posts');
    } catch {
      if (!closed && id === latest) {
        publish({ kind: 'error', busy: false, message: 'Could not load posts', action: 'Retry' });
      }
      return;
    }
    if (closed || id !== latest) return;
    if (rows.length) {
      publish({ kind: 'ready', busy: false, message: 'Posts loaded', rows, action: null });
    } else if (filtered) {
      publish({ kind: 'filtered', busy: false, message: 'No matching posts', action: 'Clear filters' });
    } else {
      publish({ kind: 'empty', busy: false, message: 'No posts yet', action: 'Create post' });
    }
  }
  return { load, dispose() { closed = true; } };
}

export function saveOnce(setBusy) {
  let saving = false;
  return async write => {
    if (saving) return false;
    saving = true;
    try {
      setBusy(true);
      await write();
      return true;
    } finally {
      saving = false;
      setBusy(false);
    }
  };
}
```

- Create a reader inside each React effect setup. Dispose it on cleanup and abort outstanding fetches when possible. Replace the complete view on publication.
- Keep a stable save guard per form across renders. Route the form submit event through it, including keyboard submits. Preserve edits on failure and offer retry.
- Use an operation ID and server-side deduplication for retries. The local guard only covers concurrent calls on that form.

## Render with the shared components

- Compose the status, button and skeleton primitives from `@theme.tools/ui`. Keep a mounted, initially empty `role="status"` node outside the results region and update its text with the message.
- Label the region “Posts” and set `aria-busy` on it during updates. Announce the final outcome once. Keep focus in the search field during automatic updates.
- Use a real link for navigation and a button for clearing filters or retrying. If a focused action disappears, move focus to the next logical control.
- During a save, retain the button name, expose its disabled state and announce “Saving changes”, then success or failure. Suppress activation in the handler when using `aria-disabled`.

## Reserve space without requiring motion

Match a card’s image ratio, a table’s columns or a paragraph’s line height. Hide decorative placeholders from assistive technology and keep them free of focus targets. For background refresh, keep valid content visible with a separate refresh status.

```css
.posts-placeholder {
  min-block-size: 4rem;
  background: var(--bg-secondary);
}
@media (prefers-reduced-motion: no-preference) {
  .posts-placeholder { transition: opacity 0.333s ease; }
  @starting-style { .posts-placeholder { opacity: 0.6; } }
}
```

## Playwright verification

Hold the posts response with a route handler before navigation. Wait for the request, assert the pending view, release a successful empty array, then check the empty view. Keep a timeout on each assertion.

```js
export async function checkList(page, release) {
  const region = page.getByRole('region', { name: 'Posts' });
  const status = page.getByRole('status');
  await status.filter({ hasText: /^Loading posts$/ }).waitFor({ state: 'visible', timeout: 3000 });
  if (await region.getAttribute('aria-busy') !== 'true') throw Error('Expected busy');
  await release();
  await status.filter({ hasText: /^No posts yet$/ }).waitFor({ state: 'visible', timeout: 3000 });
  if (await region.getAttribute('aria-busy') !== 'false') throw Error('Expected settled');
  await region.getByRole('button', { name: 'Create post', exact: true })
    .waitFor({ state: 'visible', timeout: 3000 });
}
```

Repeat with no matches, a failed read, an older response arriving last and two rapid submits. Verify keyboard focus, announcements with a screen reader and reduced motion separately.
