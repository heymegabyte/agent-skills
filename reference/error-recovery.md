# Error recovery

Use [the recovery rule](../rules/error-recovery.md). The patterns below adapt condition-based waiting and defense in depth from Superpowers.

## condition-based-waiting

Prefer the platform's native event or retrying assertion. For synchronous, nonblocking observations use a monotonic deadline. Return `undefined` while pending so a legitimate zero or false value can complete the wait.

```typescript
export async function waitFor<T>(
  observe: () => T | undefined,
  description: string,
  timeoutMs = 5000,
): Promise<T> {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new RangeError('Invalid timeout');
  const deadline = performance.now() + timeoutMs;
  while (performance.now() < deadline) {
    const value = observe();
    const remaining = deadline - performance.now();
    if (remaining <= 0) break;
    if (value !== undefined) return value;
    await new Promise(resolve => setTimeout(resolve, Math.min(50, remaining)));
  }
  throw new Error('Timeout waiting for ' + description);
}
```

- For an event use `await waitFor(() => events.find(e => e.type === 'DONE'), 'completion')`.
- For a count use `await waitFor(() => items.length >= 5 ? items.length : undefined, 'five items')`.
- Keep the label free of private values. A synchronous loop cannot interrupt blocking work. For asynchronous I/O use an operation that accepts an abort signal and enforce the same end-to-end deadline.

## defense-in-depth

1. Validate types, boundaries and required fields at entry. Refuse malformed input.
2. Check business invariants and authorization at the operation, including direct and retry paths.
3. Require the correct target and an isolated fixture for destructive tests. Confirm cleanup ownership.
4. Record only approved operational classifications and a locally generated identifier. Avoid sensitive inputs and exception dumps.

Reproduce the failure, change the owning implementation and retest the failing case alongside a valid control. Reconcile uncertain effects before retrying any non-idempotent operation.
