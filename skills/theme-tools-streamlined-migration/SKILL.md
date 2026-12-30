---
name: theme-tools-streamlined-migration
description: "Use when migrating a repository to a theme.tools consumer, extracting shared React components, aligning Vite and Cloudflare Workers configuration or checking telemetry and edge hardening."
metadata:
  version: "2.0.0"
---

<!-- budget: ~1300 -->
# Migrate a consumer to theme.tools

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

## Establish ownership

- Read `openspec/project.md`, the consumer manifest and lockfile. Confirm the upstream exports in `heymegabyte/theme.tools` before deleting local code.
- Move reusable components and adapters upstream. Keep routing, domain content, bindings and integration tests in the consumer.
- Check `theme.tools.json` for `schemaVersion: 2` and inspect `src/theme-tools-thin-shell.ts`. A generated manifest alone cannot establish runtime use.

## Check the selected archetype

Inspect `classifyRepoArchetype` and the package lists in `bin/fleet-55-repo-multi-axis-converger.ts`. The normalized directory name selects the profile.

1. `saas-shortener-link-engine` covers names ending in `.ink` except `swarml.ink`.
2. `control-plane-and-observability` covers `swarml.ink` and names ending in `.megabyte.space` except the mission and michael subdomains.
3. `media-cinema-and-directory` uses an explicit list including `bz.rocks` and `pdf.kitchen`.
4. `workstation-and-developer-platform` uses an explicit list including `agent-skills`, `install.doctor` and `theme.tools`.
5. `commercial-field-service-and-client-sites` is the catch-all, including bare `megabyte.space`. Review all proposed bindings for an unfamiliar repository.

## Inspect before applying

- The converger writes by default to every visible immediate child directory under its root. It can change instructions, OpenSpec, HTML and application code.
- Prepare an isolated parent containing only a disposable copy named exactly like the intended consumer. Run from the agent-skills root with Node 24.
- Set `REVIEW_ROOT` to that isolated parent and `CONSUMER` to the exact child name. Inspect the directory list first. Preservation skips writes only for listed names.

```bash
node bin/fleet-55-repo-multi-axis-converger.ts --root "${REVIEW_ROOT:?}" --preserve-clean "${CONSUMER:?}"
```

- Inspect `ok`, `totalRepositories` and `incompleteRepositories`. An incomplete preserved copy can exit nonzero. Confirm the working tree remains unchanged.
- For an authorized rehearsal, remove the preservation option only in that isolated copy. Review new files and tracked diffs, then repeat to detect duplicate edits.
- Verify published package exports, frozen-lockfile installation, type checks, production build and a representative consumer journey. Record rollback versions and restore points before promotion.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
