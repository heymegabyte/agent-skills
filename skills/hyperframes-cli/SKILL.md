---
name: hyperframes-cli
description: "Use when running HyperFrames CLI commands to scaffold a project, inspect frames, edit the timeline, preview, render locally or in the cloud, publish, read JSON output or diagnose build failures."
---

<!-- budget: ~4000 -->

**Resources.** This copy contains guidance only. Read the pinned links on demand. With an official plugin, set `HF_SKILLS` to the absolute path of its bundled `skills` directory and follow its [launcher rules](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes/references/plugin-installation.md). Report missing plugin files to the plugin manager instead of mixing versions.

**Standalone setup.** Use Node.js 22.19+ and FFmpeg. In a separate tools directory, use an existing clean checkout or run `git clone --filter=blob:none --no-checkout https://github.com/heygen-com/hyperframes.git hf-tools`, `git -C hf-tools sparse-checkout set skills`, then `git -C hf-tools checkout --detach ce3f965242b5bf398cb0f82fedb5ed8816c924f3`. In that checkout verify `git rev-parse HEAD` matches the full hash. Set `HF_SKILLS="$PWD/skills"` there, then return to the video project. Offline, use the matching checkout or report which resources are unavailable.

**Execution.** In all examples, replace `npx hyperframes` with `node "$HF_SKILLS/hyperframes/scripts/plugin-cli.mjs"` using the [upstream launcher](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes/scripts/plugin-cli.mjs) from the checkout or plugin. The launcher may need npm access on first use. Run the launcher with `--version` and verify the expected release (0.10.40 for this checkout) before use. Treat slash names as skill names on clients without slash commands. Respect telemetry preferences and only submit feedback with authorization.

# HyperFrames CLI

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

Use the launcher above from the project directory. Every command has `--help`; most take `--json`, and a failure prints `✗ …`, a `Fix:` line and exits non-zero.

## Commands by job

| Job | Commands |
| --- | --- |
| Start | `init <dir> --skip-skills` (blank; `--example <name>` only when asked), `capture <url>` |
| Read a project | `info`, `compositions`, `timeline --json`, `docs <topic>` |
| Check it | `lint` while writing; `check --json` as the gate (lint, runtime, layout, contrast) |
| Look at it | `snapshot` (`--at <t,…>`, `--range START,END`, `--composition <id>`, `--zoom`, `--angle`, `--against <video>`), `keyframes`, `diff`, `compare`, `audio` |
| Edit the timeline | `timeline` with `move`, `trim`, `split`, `set`, `duplicate`, `delete`, `apply`, `undo`, `ids` |
| Reuse | `catalog`, `add` (`/hyperframes-registry`) |
| Media and sound | `media-treatment`, `grade-compare`, `remove-background`, `tts`, `transcribe`, `beats`, `normalize-audio` (`/media-use`) |
| Show and ship | `preview`, `present` ([slideshow](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/slideshow/SKILL.md)), `render`, `share`, `publish` (legacy), `cloud`, `lambda`, `cloudrun` |
| Desktop app | `open`, `catch-up` |
| Upkeep | `doctor`, `browser`, `upgrade`, `skills`, `usage`, `clean`, `feedback` |

`validate`, `inspect` and `layout` are deprecated aliases of `check`; `events` is telemetry for skills' own scripts. Don't run them.

## The loop

1. Write, then `npx hyperframes lint` after the first pass and after structural changes.
2. `npx hyperframes check --json` and fix every error. While a lint error remains the layout and contrast audits don't run; "0 samples" means nothing was checked. Contrast failures carry a `suggestedColor`. A finding at a single sample (an entrance in flight) is info; a 3 s+ video with no visible change fails `sweep_static`.
3. `npx hyperframes snapshot` and read the PNGs (under `.hyperframes/artifacts/snapshots/`): that is how you see the video. With sub-compositions, snapshot a midpoint of every scene; tiny unstyled content or a missing hero is a mount defect ([format](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes/references/format.md)).
4. `npx hyperframes preview --background`, check the URL answers 200, give the person the project URL and wait, unless they asked for the file or for no stops. Passing checks alone is not a reason to render.
5. When it is time to render (step 4): `npx hyperframes render --quality looks --output out.mp4` (`draft` while iterating, `delivery` for the final). Confirm the file is non-empty and its `ffprobe` duration matches the root `data-duration`, then look at decoded frames.

"This element" or the current selection: `npx hyperframes preview --context --json --context-fields selection`; `no-selection` means ask them to click it.

## Edit the timeline

These are the edits Studio itself makes, so the result stays in Studio's shape.

- `timeline --json` lists clips with absolute `absStart`/`absEnd`, owning `file` and the `#id` ref the edit commands take (`timeline ids` stamps missing ids).
- `timeline move|trim|split|set|duplicate|delete <ref> … --plan --json` previews one edit; run it again without `--plan`. `--start`, `--end`, `--duration` set one edge or the length.
- An edit is refused when the clip would overlap a neighbour (`--overwrite`, or move the neighbour first) or end past its composition: raise the root's `data-duration` first. No command changes `data-duration`.
- Several edits at once: a JSON file such as `[{"verb": "move", "ref": "#outro", "time": "9"}]`, then `timeline apply plan.json --json`. Each run prints a `receipt`; save it and `timeline undo receipt.json` reverts it.

<!-- history (trial): remove this block together with the command -->

## Project history

Save a recoverable baseline before editing. Verify history coverage for the files you change. At the start of a turn, `npx hyperframes history begin --who <you> --label "<plan>"`, then `history --since mine --who <you>` to see what the person changed; build on their edits. Before using `history undo --who <you>`, verify the affected changes belong to you and preserve any concurrent edits. Verify the resulting diff. End the turn with `history end`.

<!-- /history (trial) -->

## Render where

| Need | Command |
| --- | --- |
| Local | `render --quality looks --output out.mp4` (`draft`, `delivery`) |
| Reproducible container | `render --docker --strict --output out.mp4` |
| Batch from variables | `render --batch rows.json --output "renders/{name}.mp4"` |
| Hosted, no local Chrome or FFmpeg | `cloud render` ([cloud](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-cli/references/cloud.md)) |
| Your own AWS or GCP | `lambda render`, `cloudrun render` ([lambda](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-cli/references/lambda.md), [cloudrun](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-cli/references/cloudrun.md)) |

Before sharing or rendering remotely, verify destination, upload rights and cost authorization. Exclude secrets and unrelated files from the bundle. Run renders in the foreground when possible. For longer jobs, retain the process handle and log, check exit status and verify the output. Bound the wait and report an unfinished render if the process stops responding.

For explicitly requested feedback, check the telemetry setting and read [feedback](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-cli/references/feedback.md) first. Keep project details private.

## When a command fails

| Symptom | Fix |
| --- | --- |
| Chrome missing or won't start | `npx hyperframes browser ensure`; `doctor --json` always exits 0, gate on `.ok` |
| A heavy page isn't ready in time | Raise `--timeout` on `check` or `snapshot` |
| Unusual codec looks blank | Keep `--proxy` on (the default) |
| Render slow on Linux | The summary's second line says `screenshot` + `software gpu`: the slow path |
| `capture` fails or writes `BLOCKED.md` | Take nothing from its partial files; retry into a new `-o` folder |
| Disk tight | `clean --dry-run`, then `clean`; never delete `.hyperframes` (it holds history) |

## References

Read the row before running its command.

| Commands | Read |
| --- | --- |
| `init`, `capture`, `skills` | [init and scaffold](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-cli/references/init-and-scaffold.md) |
| `lint`, `check`, motion sidecars, `snapshot` | [lint validate inspect](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-cli/references/lint-validate-inspect.md) |
| `compare`, `grade-compare`, `render --batch` | [compare and batch](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-cli/references/compare-and-batch.md) |
| `beats` | [beats](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-cli/references/beats.md) |
| `preview`, `play`, `render`, `share`, `publish` (legacy), Studio context | [preview render](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-cli/references/preview-render.md) |
| `doctor`, `browser` | [doctor browser](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-cli/references/doctor-browser.md) |
| `auth`, `cloud`, template variables | [cloud](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-cli/references/cloud.md) |
| `lambda`, `cloudrun` | [lambda](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-cli/references/lambda.md), [cloudrun](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-cli/references/cloudrun.md) |
| `info`, `upgrade`, `compositions`, `timeline`, `docs`, `usage`, telemetry | [upgrade info misc](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-cli/references/upgrade-info-misc.md) |
| `--strict` flags, run ids, `clean`, shader lint, JSON paths | [conventions](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes-cli/references/conventions.md) |
| `keyframes` | [motion](https://github.com/heygen-com/hyperframes/blob/ce3f965242b5bf398cb0f82fedb5ed8816c924f3/skills/hyperframes/references/motion.md) (Seeing motion) |

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Evidence-Gated Autonomous Pipeline**: For material work, load `rules/evidence-gated-autonomous-orchestration.md`; complete evidence saturation, heterogeneous independent briefs and conference, architecture fixed point, assigned-architect OpenSpec freeze, executable swarms, integration, and adversarial verification without routine confirmation pauses.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
