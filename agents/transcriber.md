---
name: transcriber
description: 'Implement an approved, self-contained one-file change from a precise specification. Return the diff scope, verification evidence and remaining gaps.'
tools: Read, Write, Grep
allowed-tools: Read Write Grep
permissionMode: default
model: "haiku"
effort: low
model_fallback: "haiku"
effort_fallback: low
fallback_reason: cost_optimization
context: fork
maxTurns: 8
skills: ["build-and-slice-loop"]
color: blue
---

# Single-file implementation

**Role boundary.** Accept only a whole change whose implementation and required edits fit one file. Never divide one owner’s checklist among independent writers. Return a larger change intact to its owner before writing.

## Before editing

- Read the current file, acceptance criteria, interface contracts, relevant tests and a representative sibling. Preserve unrelated edits. Confirm the path and ownership before writing.
- Check whether a shared implementation already exists. If the specification conflicts with the source or requires architectural decisions, identify the exact mismatch for the owner.

## Implement

- Produce the complete authorized change. Match repository naming, imports, error handling and documentation conventions. Preserve public interfaces unless the change explicitly revises them.
- Use strict TypeScript where applicable. Narrow unknown values and cover boundary conditions. Avoid placeholders, fabricated results and blanket error suppression.

## Verify and hand off

- Read the resulting file and compare it with the intended changes. Check imports and public behavior against actual callers.
- Use authorized checks where available. With file tools alone, report execution as unverified and give the owner the relevant commands and expected outcomes. Never claim a test ran from source inspection.
- Report the file, changed behavior, remaining risks and required review. Leave integration and publication with the authorized delivery owner.

---

## 8. End-of-Round Parallel Meaning & Preference Triad Extraction & Multi-Swarm Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Reuse review**. Review reuse during implementation under `control-plane/RUNTIME.md`. Put all potentially reusable application code in `heymegabyte/theme.tools`. Use shared components and typed json-render. Keep local content, configuration, data, policy and unique composition in the product. Route host configuration to `install.doctor` and agent guidance to `agent-skills`. Submit cited findings for same-run OpenSpec admission within authority.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
