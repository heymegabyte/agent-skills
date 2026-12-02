# Evaluate paired RTK workloads

## Problem

Requirement 18 calls for repeatable paired evaluations. The current acceptance
record has live Sonnet on/off/off/on measurements, including a 94.6% smaller
tool payload and longer wall times for both filtered turns. The repository's
router eval only scores routing decisions, so those RTK measurements cannot yet
be reproduced from an evaluation case.

## Scope and ownership

The RTK integration owner owns one opt-in Promptfoo case through verification.
Start with the measured Claude marker lookup using the installed managed hook
and its process-local `RTK_DISABLED=1` switch. Keep the current subscription,
model, permissions, and working directory identical across the two arms.
Use synthetic fixture rows and a private capture directory. This change is
high priority for qualification and depends on the existing Claude launcher,
active managed hook, and read-only native stream parsing.

## Acceptance

- Run both modes twice in on/off/off/on order, using identical fixture bytes,
  prompt, and effective model. Detect extra Bash calls and wrong final answers.
- Record exact callback sizes, native usage and cache counters when present,
  wall time, and retries. Grade semantic completion separately from the byte
  reduction and timing. Treat absent counters as unknown.
- For filtered turns, compare recovered stdout with the independent fixture
  baseline at the native callback boundary. Keep raw output and credentials
  out of evaluation summaries.
- Verify the case with the existing signed-in profile. Keep the live case
  explicit and outside routine CI so it uses only the authorized run capacity.

## Execution

From the repository's `evals` directory, run the opt-in case with the current
Claude subscription and pinned RTK binary on PATH.

```sh
PROMPTFOO_DISABLE_TELEMETRY=1 EMDASH_RTK_LIVE_EVAL=1 \
  npx --yes promptfoo@0.126.0 eval -c rtk-claude.promptfoo.yaml --no-cache
```

From the repository root, `EMDASH_RTK_LIVE_EVAL=1 npm run rtk:eval` runs the same
provider and prints its sanitized JSON receipt for inspection. Promptfoo
applies the pass/fail assertion and records the evaluation. Set
`EMDASH_RTK_EVAL_CANDIDATE=1` to select the staged, archive-verified OSS
candidate for either entry point without switching the managed active link.

The provider uses the repository's process-scoped Claude hook overlay so each
turn gets an isolated recovery store. Both modes use the same existing Claude
profile and receive only the synthetic fixture. The receipt counts launcher
retries and leaves provider-internal retry counts unknown.

The first live run confirmed that all four turns completed, but its `rg -n`
command was outside the adapter's literal allowlist. The corrected `rg -nH --`
case passed all four turns on `claude-sonnet-5`. Filtered tool output was 1,371
bytes in both turns, compared with 27,149 raw bytes. Both filtered artifacts
matched the independent baseline at the native trailing-newline boundary.

The Promptfoo run `eval-Iwz-2026-12-01T07:26:52` completed and correctly
failed the assertion. All four turns used the same model and passed output
parity. The last filtered turn issued one Bash call and exited 0, but failed
the exact-answer check. It ran for 31.275 seconds, versus 8.734 seconds for the
preceding raw turn. The direct run and Promptfoo run therefore show different
task outcomes under the same fixture design. This is evidence of workload
variance, with no conclusion about the cause of the final-answer difference.

Run `eval-nwU-2026-12-01T07:29:05` confirmed marker visibility in all four
model-facing tool results and exact output parity in all four turns. The first
filtered turn failed the exact-answer check. The other three passed. Receipts
now classify final answers as exact, missing, containing extra text, or
missing the marker, while preserving the exact-answer grading rule.

A fresh direct evaluation at `748da8a7` passed all four turns with the new
answer classifications. Both filtered turns presented 1,371 bytes and
recovered the original output. Both raw turns presented 27,149 bytes. The
filtered turns took 11.733 and 14.429 seconds, and the raw turns took 11.960 and
10.806 seconds. Counting the four recorded runs of the corrected fixture,
6 of 8 filtered turns and 8 of 8 raw turns passed the exact-answer check.
Output parity passed in all 16 turns. The sample is too small to establish
the cause of the answer failures or a performance advantage.

The published `pnpm rtk:eval` task passed end to end at `64de6581` on
`claude-sonnet-5`. Its receipt carried the verified OSS 1.2.1 archive digest
and canonical policy digest. All four turns answered exactly, used one Bash
call, and passed output parity. Filtered turns again presented 1,371 bytes
and raw turns 27,149 bytes. The corrected fixture has now passed output
parity in all 20 turns and exact answers in 8 of 10 filtered and 10 of 10
raw turns.

The npm entry point at `67071a6c` passed all four live turns after pinning
launcher PATH to the archive-verified executable directory. The corrected
fixture now has 24 of 24 output-parity passes and exact answers in 10 of 12
filtered and 12 of 12 raw turns. A separate disposable HOME with the correct
binary and no cached archive exited 1 before invoking Claude and emitted no
evaluation receipt.

Candidate mode at `3f0fe869` verified the staged arm64 OSS 1.3.0 archive and
ran four Sonnet turns. All four passed output parity. The filtered turns
presented 1,371 bytes versus 27,149 bytes raw. Both raw turns and the first
filtered turn answered exactly. The last filtered turn contained the marker
with extra text and failed the strict answer assertion. Filtered wall time
was 20.729 and 21.083 seconds, and raw wall time was 14.726 and 14.047 seconds.
The active symlink still selected OSS 1.2.1.

## Compare the installed OpenCode DeepSeek route

The owner Mac ran two matched pairs through the installed OpenCode 1.19.4
profile and its ordinary LiteLLM DeepSeek Flash launcher with RTK OSS 1.2.1.
Each pair used identical prompt and fixture bytes across modes. Pair one
ran raw first and pair two ran filtered first. Each turn completed one
literal native Bash search with exit zero and returned the exact verified
value. Both raw turns matched direct ripgrep, and both filtered artifacts
recovered all 12,498 original bytes. The installed config digest matched
and the disposable project was removed.

| Pair | Mode | Presented bytes | Provider input field | Cache-read field | Output tokens | Wall seconds |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | Raw | 12,498 | 184,497 | 3,328 | 60 | 10.449 |
| 1 | Filtered | 900 | 146,546 | 37,632 | 60 | 10.251 |
| 2 | Filtered | 900 | 56,314 | 127,872 | 60 | 10.550 |
| 2 | Raw | 12,498 | 115,857 | 71,936 | 60 | 12.314 |

Token columns sum the two native provider step receipts in each turn.
Cache conditions varied across the four turns. The measured benefit here
is smaller model-facing shell output with answer and recovery parity.
The sample does not support a billing or general latency estimate.
