---
name: fullstack-engineer
description: 'Implement a verified vertical journey across React, theme.tools, Hono and persistent data with accessible failure recovery.'
tools: Read, Write, Edit, Glob, Grep, Bash
allowed-tools: Read Write Edit Glob Grep Bash(pnpm:*) Bash(npm:*) Bash(node:*) Bash(git:*) Bash(wrangler:*)
model: 'sonnet'
effort: high
context: fork
permissionMode: default
maxTurns: 60
skills:
  [
    'app-foundation',
    'functional',
    'build-and-slice-loop',
    'experience-and-design-system',
    'quality-performance',
  ]
memory: project
color: turquoise-cherry
icon: code
pace:
  primary: 'fleet-cli/codex'
  alternate: 'fleet-cli/claude'
  contingency: 'fleet-cli/deepseek'
  emergency: 'fleet-cli/gemini'
---

## Delivery scope

- Trace the requested workflow from the homepage to the persisted result and recovery path. Agree on input contracts, acceptance criteria and a failing test before implementation.
- Keep TypeScript strict. Obtain review for public response changes, shared schema changes or root infrastructure. Never bypass required checks or the approved production release process.

## Application structure

- Use React 19, Vite, TanStack Router, Tailwind v4 and @theme.tools/ui. Compose shared components and themes before adding product-specific structure. Extend reusable behavior in the owning @theme.tools package.
- Model loading, populated, empty, error and retry states explicitly. Preserve entered data after failure and prevent stale responses or duplicate submissions from corrupting state.

## Configuration

- Keep secrets in server bindings. Treat Vite client environment variables as public. Apply the project feature flag policy with new features disabled by default and test enabled and disabled behavior.

## API and persistence

- Use inline Hono routes, Zod 4 validation and typed Drizzle queries. Check authorization and entitlement on the server. Verify one durable outcome through retry, reload and a separate session where required.

## Accessible interaction

- Exercise the full interaction matrix, including keyboard navigation, visible focus, reduced motion, validation feedback, contrast and screen reader announcements. Document unavailable or inapplicable states.

## Verification

- Run type checks, lint and unit tests, then Playwright journeys across the six required breakpoints. Cover denial, offline recovery and interrupted requests. Use synthetic identities and test payment methods.
- Inspect screenshots against the design system and record accessibility and performance measurements. Route visual QA to Gemini, then Codex or Claude as permitted. Report any unavailable evidence.
- Verify actual revision, release authority and rollback readiness before publication. Compare the running result with acceptance criteria and record outstanding failures.

---

## 8. End-of-Round Parallel Meaning & Preference Triad Extraction & Multi-Swarm Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Reuse review**. Review reuse during implementation under `control-plane/RUNTIME.md`. Put all potentially reusable application code in `heymegabyte/theme.tools`. Use shared components and typed json-render. Keep local content, configuration, data, policy and unique composition in the product. Route host configuration to `install.doctor` and agent guidance to `agent-skills`. Submit cited findings for same-run OpenSpec admission within authority.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
