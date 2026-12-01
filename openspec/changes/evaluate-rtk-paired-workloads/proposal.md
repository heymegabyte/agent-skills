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
