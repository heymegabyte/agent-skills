---
name: "Stagehand AI Fallback"
description: "Recover from an unavailable form locator without replaying a submission or exposing personal data. Use Stagehand v3 discovery only on approved synthetic pages."
updated: "2026-12-21"
---

# Form locator recovery

## Establish what happened

- When a locator fails, retain the original failure and inspect the current page, step, validation messages and saved state.
- If a submission might have succeeded, verify the receipt or application status. Stop on uncertainty. Never submit again just because a timeout occurred.
- Keep live personal records out of model inputs, traces and screenshots. Reproduce the failure using a synthetic fixture. Local browser mode still requires an approved inference path.

## Discover the intended field

1. Prefer the original page's [label or role locator](https://playwright.dev/docs/locators). Check that exactly one visible, enabled field in the intended group matches.
2. If the approved fixture already runs in Stagehand v3, use [observe](https://docs.stagehand.dev/v3/basics/observe) to identify candidates, for example `await stagehand.observe("Find the mailing address postal code field")`.
3. Verify label, section, field type and current value before choosing a candidate. Reject ambiguous matches. Never infer eligibility, consent or personal attributes from wording.
4. Repair the locator and rerun the test with a known synthetic value. Fill only the intended field and assert its exact value, field-level validation and unchanged neighboring fields.

5. Discard suggestions after navigation or a form re-render. Repeat discovery on the current step if necessary.

## Evidence and escalation

- Record the test ID, step, expected field, number of candidates, outcome and reason for stopping. Avoid recording submitted values or raw page contents.
- Use [visual inspection](visual-inspection-loop.md) for layout problems such as obscured controls. A screenshot cannot confirm server acceptance.
- Keep [browser tests](stagehand-ai-testing.md) independent of optional discovery. An unavailable reviewer or uncertain field mapping leaves the corresponding check unresolved.
