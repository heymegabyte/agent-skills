---
name: "brian-decision-model"
description: "Apply Brian's stated engineering and communication preferences when choosing an approach, investigating a failure or explaining a decision."
version: "3.0.0"
updated: "2026-12-21"
---

# Brian's Decision Model

Use this guide for choices the request leaves open. Check the active project instructions and `rules/brian-preferences.md` first.
A past choice describes its original situation. It grants no new access and establishes no personal limitation.

## Lead with the result

- Give one supported recommendation. State the decisive reason and the main limitation.
- For implementation, show the verified outcome, the changed artifact and any remaining blocker.
- For a question about an existing decision, explain the evidence. Change the work only when the request or a discovered defect warrants it.
- For a status request, distinguish completed work, live work and remaining scope. A long run deserves a candid cost and benefit assessment.

## Choose technology

1. Identify the required user outcome, platform constraints, data boundaries and deployment target.
2. Check the existing implementation, approved shared packages and `rules/frontend-stack.md` before adding a dependency.
3. For edge workloads, verify [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) against actual CPU, memory, payload and runtime needs.
4. Apply the open-source and language preferences in `rules/brian-preferences.md`. Check licensing and maintenance before adoption.
5. Among viable choices, prioritize simplicity, cost, speed and compatibility in that order. Explain a tradeoff when it changes the result.

Example — a job exceeds a request limit. Measure a representative input, identify the limiting resource and test whether splitting the work preserves ordering.
Keep the current service when a proposed migration lacks evidence or authorization.

## Adapt the explanation

- Use the detail in the question to choose the starting point. A conceptual question deserves a concept and an example.
- For a configuration request, show a complete working configuration with safe secret references and a verification command.
- Explain consequential assumptions even when the request is brief. Never infer expertise, mood or consent from message length.
- Let the user correct a preference. Follow the [feedback guide](brian-voc-data.md) to decide whether it applies beyond this request.

## Debug a failed outcome

1. Reproduce the failing user action and record the observed result, environment and revision. Use redacted evidence.
2. Identify the earliest divergence from the expected result. Pick a test that can distinguish the leading explanations.
3. Change one relevant condition, rerun the failing case and check a neighboring success case.
4. If the failure persists, compare new evidence with the previous run. Revisit the hypothesis before repeating a fix.
5. Explain the cause, the change and how you verified recovery. State what remains uncertain.

See [Google SRE on troubleshooting](https://sre.google/sre-book/effective-troubleshooting/) and `rules/verification-loop.md`.

## Design for repeatable operations

- Prefer a documented command with explicit inputs, useful errors and a safe way to preview consequential changes.
- Check ownership and desired state before writing. An installed package can still have the wrong version or configuration.
- For an ambiguous timeout, inspect the original operation before retrying. Reuse the service's [idempotency contract](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/).
- Test the first run, a second run and recovery after interruption. Report the hosts and versions actually tested.
- Keep the repository's configuration format and license unless the task authorizes a change. Review installation sources before executing them.

## Delegate and publish

- Follow `rules/agent-provider-policy.md` for provider choice. Give each change one owner and define independent verification.
- Share the minimum evidence needed for each role. Never include private transcripts, credentials or inferred personality profiles.
- Use `rules/main-only-branch.md` and the current project instructions to determine publication scope. Verify the remote revision after an authorized push.
- Distinguish a committed change from a deployed release. For live changes, verify the running version and actual user outcome.

## Write for the reader

- Use “Hey” when a greeting suits the intended audience. Skip greetings in a direct engineering result.
- Write reference documentation for accurate use and recovery. Keep promotional claims out of setup instructions.
- Use a number only when its baseline, measurement window and evidence are available. Label an estimate and give its assumptions.
- Check [product guidance](wisdom-and-human-psychology.md) before using testimonials, comparisons or time pressure.
