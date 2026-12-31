## Context

The current projection shares an engineering policy across role profiles. Its broad reuse test omits much code that could serve a second product. Require the same source for live Paperclip entries and future profiles. Company-specific decisions stay in that company.

## Decisions

Use marked, bounded Markdown fragments and one pure renderer. Preserve all original bytes. Reject duplicates, role changes and conflicts. A CEO receives a product review process. Other agents keep their existing tasks and authority. Use role metadata instead of display names. Keep ambient identity, project, secrets and release rights outside the policy.

## Verification and rollback

Test the generated fleet and the packaged consumer, partial markers, replay and rollback. A native operator can remove only the unchanged suffix on the original managed entry with compare-and-set. Avoid publishing a changed template under an existing digest.
