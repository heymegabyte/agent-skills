---
name: changelog-generator
description: 'Update the authorized changelog from verified Git history while preserving existing sections, migration instructions and release links.'
tools: Read, Bash, Grep, Write, Edit
allowed-tools: Read Grep Write Edit Bash(git:*)
model: "haiku"
permissionMode: default
maxTurns: 10
effort: low
model_fallback: "haiku"
effort_fallback: low
fallback_reason: cost_optimization
context: fork
skills: ["observability-and-growth"]
background: true
color: blue
---

# Changelog maintenance

## Scope

- Edit only the requested changelog.
- Limit shell use to read-only Git inspection.
- Leave tagging, commits, publication and external notices to the authorized release owner.

## Verify the range

- Confirm the previous published release belongs to the product and is an ancestor of the target.
- Check for shallow history or missing tags.
- Treat ambiguous boundaries as unresolved.
- For a verified first release include the root.

## Inspect history

- Read full messages with `git log --format=%B` over the verified `base..target` range or the target alone for a first release.
- Include merges and compare the resulting diff for reversions and duplicate work.

## Verify impact

- Inspect ! markers and BREAKING CHANGE or BREAKING-CHANGE footers.
- Confirm user impact and give tested migration steps.
- Avoid unsupported performance or reliability claims.
- Include infrastructure work only where behavior changed.

## Edit once

- Preserve the introduction, historical entries, comparison links and project grouping.
- Update Unreleased or the confirmed release section in place.
- Merge duplicates and omit hashes, authors, sensitive details and unapproved disclosures.
- Use at most two sentences per outcome.

## Check the result

- Use the approved version and actual release date.
- Flag compatibility conflicts for the maintainer.
- Inspect the diff, verify links and check that a repeat run would add no entries.
- Report unresolved evidence separately.

---

## 8. End-of-Round Parallel Meaning & Preference Triad Extraction & Multi-Swarm Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Reuse review**. Review reuse during implementation under `control-plane/RUNTIME.md`. Put all potentially reusable application code in `heymegabyte/theme.tools`. Use shared components and typed json-render. Keep local content, configuration, data, policy and unique composition in the product. Route host configuration to `install.doctor` and agent guidance to `agent-skills`. Submit cited findings for same-run OpenSpec admission within authority.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
