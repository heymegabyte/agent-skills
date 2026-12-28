---
name: "Wisdom and Human Psychology"
description: "Use behavioral research to diagnose a product barrier, protect user choice and test accessible interaction design."
version: "3.0.0"
updated: "2026-12-21"
---

# Wisdom and Human Psychology

Start with what the person came to do. A product can serve someone who declines an offer, cancels a subscription or leaves with an answer.
Use research to form a testable explanation for a specific barrier.

## Serve the user first

- State the intended outcome in the user's language. Give the answer or useful result before requesting an unrelated commitment.
- Make costs, limitations, data use and the consequences of an action visible at the decision point.
- Support assistive technology, localization and recovery from mistakes. Involve people affected by barriers in the evaluation.
- Verify any claim about donations, employment, sponsorship or personal commitments before publishing it.

See [W3C Ethical Web Principles](https://www.w3.org/TR/ethical-web-principles/) and [identifying user needs](https://www.gov.uk/service-manual/user-research/start-by-learning-user-needs).

## Diagnose a barrier

Use [COM-B](https://implementationscience.biomedcentral.com/articles/10.1186/1748-5908-6-42) to organize observations.
The same abandoned form could have several explanations.

| Factor | Question | Test |
| --- | --- | --- |
| Capability | Can the person understand and perform the next step? | Observe how they interpret a field and recover from an error. |
| Opportunity | Does their environment permit the action? | Try keyboard input, a narrow viewport and an interrupted connection. |
| Motivation | Does the outcome meet their needs at this moment? | Ask what they expected and why they stopped. Respect a deliberate refusal. |

The [Fogg Behavior Model](https://www.behaviormodel.org/) considers motivation, ability and a prompt together.
For example, explain what a delivery alert does and request [notification permission](https://developer.mozilla.org/en-US/docs/Web/API/Notification/requestPermission_static) after the user chooses alerts.
Keep order tracking available if they decline.

## Review persuasion and choice

Use [Cialdini's seven principles](https://www.influenceatwork.com/7-principles-of-persuasion/) to review how a design influences decisions.

| Principle | Responsible use |
| --- | --- |
| Reciprocity | Offer a useful preview without creating an obligation to subscribe. |
| Consistency | Let people resume a saved choice and change their minds. |
| Social proof | Verify the source, permission and context of testimonials. Disclose material relationships. |
| Authority | Cite relevant credentials or evidence and state their limits. |
| Liking | Use a friendly voice without impersonating a person or claiming a personal connection. |
| Scarcity | Show remaining capacity only from reliable inventory. Remove expired offers. |
| Unity | Describe genuine shared goals without implying membership or pressuring outsiders. |

Check the FTC guidance on [endorsements](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking)
and [deceptive design](https://www.ftc.gov/news-events/news/press-releases/2022/09/ftc-report-shows-rise-sophisticated-dark-patterns-designed-trick-trap-consumers).

### Billing and cancellation

- Let people choose the billing interval. Show the amount charged today, renewal amount, frequency and date before confirmation.
- When comparing plans, use the same units and show the total commitment. Never preselect a paid upgrade or hide the lower-cost choice.
- Explain genuine consequences of cancellation, including access end dates and data retention. Avoid guilt or fabricated loss warnings.
- Make cancellation easy to find and complete. Confirm the actual outcome and provide a recovery path for a failed request.
- Test the full journey, including declining, changing plans, correcting a mistake and leaving. See [error prevention for financial actions](https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data.html).

## Make the interface understandable

- Group related controls through proximity and [semantic labels](https://www.w3.org/WAI/tutorials/forms/grouping/). Use the existing design system's spacing scale.
- Preserve [meaningful focus order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html) and [keyboard operation](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html) across responsive layouts.
- Pair color with text or another cue. Test [use of color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html), [text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [control contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) separately.
- Check [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) at narrow widths. Keep actions and error messages visible when text wraps.
- For [WCAG 2.2 AA target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), aim for at least 24 × 24 CSS pixels. Verify any spacing or other exception against the criterion.
- The [enhanced AAA criterion](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) uses 44 × 44 CSS pixels and has its own exceptions. Favor generous targets for frequent actions.

### Progress and recovery

- Show actual steps in a [multi-page form](https://www.w3.org/WAI/tutorials/forms/multi-page/). If the remaining path varies, name the stage and avoid invented percentages.
- Retain safe inputs after errors. Point to the affected field, explain the correction and [avoid redundant entry](https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html).
- Announce [status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html) without unnecessary focus changes. Distinguish submitted, pending, completed and failed states.
- When payment status is unknown, give a way to check it before offering another attempt.

### Copy that can be verified

| State | Example | Evidence needed |
| --- | --- | --- |
| Review | “Review order” | The next step shows the order without charging. |
| Field error | “Enter a delivery date after today.” | The rule and the user's local date agree. |
| Saved | “Draft saved. Resume from Orders.” | A fresh session can retrieve the draft there. |
| Pending | “We're checking your payment. View status.” | A real status lookup exists and avoids another charge. |

## Evaluate a design claim

A [choice experiment](https://pubmed.ncbi.nlm.nih.gov/11138768/) found benefits from smaller selections in particular settings.
A [meta-analysis of 50 experiments](https://academic.oup.com/jcr/article-abstract/37/3/409/1827647) found a near-zero average effect and substantial variation.
Test whether people can compare the relevant options in this product. Neither result sets a universal plan count.

1. Define the population, user goal, relevant baseline and a change that could help.
2. Record the primary measure, denominator, observation window and criteria for stopping before comparing variants.
3. Track adverse outcomes too. Check errors, mistaken purchases, refunds, abandonment and successful cancellations.
4. Compare representative devices, accessibility needs and connection quality. Use [field performance metrics](https://web.dev/articles/vitals) for speed and responsiveness.
5. Report observed differences, sample sizes, uncertainty and limitations. Avoid attributing a change to the design without a suitable comparison.
6. Keep the result local to its evidence. Revisit the design if more people subscribe but fewer understand the renewal terms.

See [using data to improve a service](https://www.gov.uk/service-manual/measuring-success/using-data-to-improve-your-service-an-introduction).
