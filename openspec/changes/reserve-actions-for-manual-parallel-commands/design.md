## Design

The core pack loads one rule alongside the normal main-branch policy. Guides
show runner-independent commands, applicability decisions, evidence and failure
handling. An optional manual run may supply extra evidence. A missing runner
or incomplete required result still blocks sign-off. Existing workflow paths
remain valid as audit inputs and historical diagnostic targets.

## Verification

Run `npm run validate`, `node bin/gen-codex-skills.mjs --check` and
`openspec validate reserve-actions-for-manual-parallel-commands --strict`.
Run `node openspec/changes/reserve-actions-for-manual-parallel-commands/verify.mjs`
to check the portable routing and examples. None of these checks dispatches
a workflow or establishes runner uptime.
