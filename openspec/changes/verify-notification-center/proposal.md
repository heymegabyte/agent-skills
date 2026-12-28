# Reconcile notification history and delivery

## Why

The bell counted one page, changed unread state after failed requests and leaked polling timers. Its preferences could not represent channel choices per category.

## What changes

Keep psnotify authoritative. Model per-recipient append-only inbox events, read markers and archive markers. Show a React adapter and require saved preferences before delivery.

## Impact

The change covers a reference guide and local tests. No browser permission changes, email or push delivery are involved.
