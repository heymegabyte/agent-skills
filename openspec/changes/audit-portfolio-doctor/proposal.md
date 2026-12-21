## Why

A successful JSON report command does not guarantee healthy infrastructure. The portfolio collector can return a failed runner or unhealthy gateway with exit zero.

## What changes

Interpret gateway and runner observations directly. Scope the short doctor probe to local service health so GitHub workflow collection cannot exhaust its time budget.
