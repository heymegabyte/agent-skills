## Context

The scanner already splits action clauses before classifying their direction. A subsequent action may share a negative modifier with an earlier one.

## Decisions

Carry an explicit leading prohibition across a list of recognized actions. Clear it at a sentence boundary, contrast or new modifier. Preserve the actual modifier for reviewers while matching each action on its own terms. Inspect Markdown with the existing mask before interpreting separators.

## Risks

Natural language remains ambiguous. Limit inheritance to explicit prohibitions and coordinated actions. Retain the advisory status and compare the same rule files before and after. Check both missing and spurious matches with controlled examples.

## Verification

The baseline at `643f63c9` produced 357 candidates. Running the revised scanner on the same files retained 356 unchanged and removed one misread restriction in `full-autonomy.md`. Its list prohibits disabling safeguards. The other rule asks for an isolated permission check. Both can be followed together.

Fixtures exercise the original Angular wording, explicit contrasts, independent lines, negative verbs, formatted lists and unrelated topics. Ambiguous prose still requires human review.
