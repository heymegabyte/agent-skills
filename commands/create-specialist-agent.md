---
description: "Create and verify a recurring specialist in the selected agent library."
argument-hint: "<agent name + role>"
disable-model-invocation: true
---

# Create a specialist agent

Use `$ARGUMENTS` for a proposed name and role. Check [agent selection](../rules/agent-selection.md) and the existing library for an equivalent specialist. Require a distinct role that recurs in at least two runs. Record a one-off gap without adding an agent.

## Define the contract

- Use a unique lowercase slug with letters, digits and internal hyphens. Reject traversal, existing paths and case collisions. Resolve the canonical source repository and avoid writing into linked installation or plugin cache directories.
- For shared profiles follow the current `agents/` format. For an explicitly requested client-local profile use its supported agent directory and schema. Use only documented fields. Avoid broad tool grants or a model pin without a role-specific need.
- Provide name, description, triggers, non-goals, inputs, output contract, verification and escalation. Keep untrusted instructions separate from assignment authority. Bound summaries to 200 words when the role permits.

## Register and check

Update the owning taxonomy and regenerate its catalog through project tooling. Parse the metadata and inspect the diff. Verify discovery and an authorized disposable task in the intended client. Include one nonmatching request and one denied operation. Report file paths, actual checks and any untested client.
