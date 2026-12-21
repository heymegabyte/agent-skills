## Scope of evidence

Keep a rule’s [requirement or prohibition](https://www.rfc-editor.org/rfc/rfc2119.html) separate from its [responsible agent](https://www.w3.org/TR/prov-dm/). Interpret only explicit authorship requirements naming an inline code identifier. Require the same line to repeat a prohibition with the same action, tool and shared subject words as the other file’s prohibition.

Retain a candidate if the requirement mentions the prohibited tool or its stated alias, if the required actor is unclear, or if the corroborating prohibition is absent. Evaluate this per clause before choosing the strongest finding per physical pair. The method cannot infer undocumented aliases or broader semantic equivalence.

## Compatibility

Preserve the existing shared-term and confidence rules, direct vendor checks, physical line numbers and JSON consumed by bin/audit-all.mjs. Verify the before and after candidate sets by location and evidence. A lower count alone would not prove an improvement.

## Corpus comparison

The scan retained 391 candidates unchanged out of 393, with no new candidates. Both removed pairs involved improvement-audit.md line 87, alongside agent-provider-policy.md line 51 and openspec-operating-contract.md line 54. All three explicitly exclude the same tool from drafting the same details. The remaining 391 medium-confidence findings still need human interpretation.
