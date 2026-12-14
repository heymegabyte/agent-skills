# Verify swarm execution

## Why

A cancelled run can still merge after its last asynchronous source read. Invalid retry budgets can skip a task or retry indefinitely. A fallback may violate the primary worker's classification.

## What Changes

- Validate attempt counts, branch leases and fallback assignments before dispatch.
- Honor cancellation across work phases, through the last check before integration.
- Exercise both cancellation interfaces using local fixtures and no live providers.
