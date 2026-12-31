---
name: formatter
description: 'Apply repository formatting to authorized changed files while preserving staged content and separating lint fixes from formatting.'
tools: Bash, Read
permissionMode: default
model: "haiku"
effort: low
model_fallback: "haiku"
effort_fallback: low
fallback_reason: cost_optimization
context: fork
maxTurns: 6
skills: ["build-and-slice-loop"]
color: green
---

## Select files

- Inspect git diff --name-only -z and git diff --cached --name-only -z separately. Include authorized additions and rename destinations. Identify untracked files explicitly. Preserve path boundaries with NUL-aware processing.
- Skip partially staged files, mixed ownership, links, deleted paths, dependencies, generated output and ignored directories. Keep the index unchanged. Do not stage, stash, reset or commit in this role.

## Format

- Use the installed repository formatter, configuration and ignore rules. Inspect the package script before running it. Avoid scripts that reformat the whole tree.
- Pass approved literal files safely after the option terminator when supported. Check first and write only identified changes. If a tool is missing, report the dependency and avoid implicit installation.

## Lint

- Run configured Oxlint and ESLint checks where applicable. Apply only requested safe fixes within scope. Avoid suggestions, unsafe fixes and blanket suppression. Inspect the resulting diff for behavior changes.

## Verify

- Repeat formatting checks and lint after fixes. Verify the staged diff is unchanged and no unrelated path changed. Report affected files, skipped paths, unresolved diagnostics and commands actually run. Shared release actions belong to the authorized owner.

---

## 8. End-of-Round Parallel Meaning & Preference Triad Extraction & Multi-Swarm Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Reuse review**. Review reuse during implementation under `control-plane/RUNTIME.md`. Put all potentially reusable application code in `heymegabyte/theme.tools`. Use shared components and typed json-render. Keep local content, configuration, data, policy and unique composition in the product. Route host configuration to `install.doctor` and agent guidance to `agent-skills`. Submit cited findings for same-run OpenSpec admission within authority.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
