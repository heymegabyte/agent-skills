## Evidence

The [OpenSpec model](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md) groups scenarios under requirements. The local delivery traceability specification connects individual requirements to their tasks. Independent lists lose those relationships.

## Decisions

Derive task mappings from the actual Markdown. Preserve existing contract fields and digests for unchanged valid inputs. For a task listing multiple requirements, require a matching scenario for each one and reject unrelated scenarios. Check coverage by parent and scenario together.

Check each admitted improvement within one change. Verify the planner output before materialization and check the frozen artifacts again so other compilation adapters cannot bypass the requirement.

## Limits

This validates the structured Markdown contract. It cannot infer that the prose or implementation fulfills its stated intent. Runtime acceptance and review remain necessary.
