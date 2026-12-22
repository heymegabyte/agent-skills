# Routing Matrix

Choose the smallest place that can prevent a repeat mistake. Check the existing owner and update an applicable instruction before creating a second copy.

## Decision Table

| Signal | Destination | Check |
| --- | --- | --- |
| One-off clarification | Current conversation | Leave no durable record unless it changes future work. |
| Local constraint or regression | Project documentation, source or regression test | Reproduce the problem in that project. |
| Durable working preference | [AGENTSKILLS.md](AGENTSKILLS.md) or private user settings | Keep personal details private. Verify the intended client loads the preference. |
| Shared requirement | Applicable rule under `rules/` | State scope, exceptions and an observable outcome. |
| Repeatable procedure | A skill and its discovery entry | Test a matching request and a similar request outside its scope. |
| Reusable request with specific inputs | Existing focused prompt or environment prompt | Check prerequisites, exclusions and expected evidence. |
| Deterministic check | Test or supported client hook | Confirm registration and exercise both success and failure. |
| Independent work with separate context | Authorized agent profile | Bound its access, ownership and handoff. Verify the result. |
| Verified reason for a change | Checkout ledger | Record evidence and residual risk. Keep instructions in the owning source. |
| Obsolete material worth retaining | Checkout archive | Check consumers and record the replacement or reason for retirement. |

## Classification Heuristics

A repeated request to fix one repository's broken link may justify a local test. A procedure for validating relative links across projects can become a skill. Repetition alone cannot decide scope.

- Check the [skill router](_router.md) and [lesson policy](rules/prompt-as-training-signal.md) first. Keep private transcripts, credentials and customer data out of shared artifacts.
- Choose a prompt when reusable wording and inputs suffice. Prefer a skill when the agent needs discovery cues, resources or a procedure with verification.
- Keep an explicit manual check where hooks or delegation are unavailable. A prompt, skill or profile cannot confer permission to publish or modify another repository.

## Client scope

[Claude Code](https://code.claude.com/docs/en/memory) uses CLAUDE.md, [Gemini CLI](https://geminicli.com/docs/cli/gemini-md/) uses GEMINI.md by default and [Codex](https://developers.openai.com/codex/guides/agents-md/) uses AGENTS.md. These files convey project instructions. Discovery, precedence and imports vary by client.

Check the effective instructions from the target working directory. Use supported references or a verified synchronization process for shared text. A nearby AGENTSKILLS.md file alone cannot establish that a client read it.

## Cross-References

The package includes this matrix and [the platform convergence prompt](prompts/platform-convergence.md). Use a matching source checkout for the following materials. Links point to the current main branch.

- Start with the [authoring guide](https://github.com/heymegabyte/agent-skills/blob/main/spec/AUTHORING.md) and [skill example](https://github.com/heymegabyte/agent-skills/blob/main/template/SKILL.md.example).
- Compare the [prompt index](https://github.com/heymegabyte/agent-skills/blob/main/prompts/00-index.md) and [prompt policy](https://github.com/heymegabyte/agent-skills/blob/main/prompt-library-policy.md).
- Follow the [retrospective policy](https://github.com/heymegabyte/agent-skills/blob/main/retrospective-policy.md), [ledger](https://github.com/heymegabyte/agent-skills/blob/main/LEDGER.md) and [archive guide](https://github.com/heymegabyte/agent-skills/blob/main/archives/README.md).
