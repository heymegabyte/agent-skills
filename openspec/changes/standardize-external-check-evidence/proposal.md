## Why

Trusted agent-skills hosts need a consistent record that ties an external acceptance check's observed result to the exact invocation, check source, and pinned dependency excerpts.

## What Changes

Add one reusable Markdown template at `control-plane/templates/external-acceptance-evidence.md`. It combines the accepted source and dependency evidence with the host-approved command, exit status, and source digest. The frozen host-approved Bun template check is the sole acceptance check. The change closes at integration.
