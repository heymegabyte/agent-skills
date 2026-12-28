**Architect Role:** assigned

## Context

The source baseline is `34d52cd43866297d466022c36ed4c540f9a1a2a0`. The accepted instructions establish exact check source and pinned dependency excerpts. The admitted improvement adds the frozen command, observed exit status, and source digest. The supplied evidence supports planning. Acceptance remains unverified because the packet omits the literal invocation, exact check source, pinned excerpt contents, host digest convention, and observed exit status.

## Goals / Non-Goals

Give trusted hosts one reusable, self-describing Markdown template with five empty fields in a stable order. The scope is the single owned documentation path. Code, code blocks, external links, deployment, extra checks, and post-integration follow-up are outside scope.

## Decisions

Keep the approved invocation and verbatim check source in distinct fields. Record the digest algorithm and value for that source according to accepted host materials, with no default. Qualify each verbatim dependency excerpt with its full originating commit ID and repository-relative path. The host assigns authority, provider, and execution settings and materializes the validated artifacts. One host-assigned delivery owner handles both checklist lines through integration. Use the frozen host-approved Bun invocation for acceptance. Report each required input still unavailable from accepted host materials as a specific blocker and leave acceptance unverified without an observed run.
