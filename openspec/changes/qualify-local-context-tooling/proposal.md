## Why

The fleet needs evidence routing that reduces context while preserving source fidelity, command semantics, and reproducible handoffs.

## What Changes

Pin and verify CBM and Context Mode using existing provisioning and native profile integrations. Extend the qualified RTK owner only where needed.

## Capabilities

### New Capabilities

- `qualify-local-context-tooling`

## Impact

Dependencies: define-context-routing-contract.

Verification: Documentation and release checks, real schemas, TS/JS/Bash coverage, scope freshness, hook collision checks and reversible per-profile activation.

For OpenCode profiles that enable RTK, a managed wrapper loads the pinned native Context Mode plugin and leaves Bash presentation to RTK. The wrapper must preserve evidence tools, pre-execution checks and other events. Test both plugin orders against the same recovery fixture.

The existing OpenCode launcher shall add the evidence adapter only to its own generated RTK configuration when the host supplies a readable staged plugin path. Caller-supplied configuration, credential selection and RTK bypass remain authoritative.

Add a repeatable persistent OpenCode profile activation command for the verified evidence adapter. It must preserve the existing RTK declaration, install one owned plugin declaration atomically, verify repeat runs, and remove only a matching declaration during rollback. Qualify activation and rollback on a compatible host.
