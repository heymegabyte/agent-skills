# Continuous project delivery

Use this for an authorized standing mandate. A time-limited campaign ends at its original deadline. Keep only separately authorized ongoing work.

## On a sweep or a milestone event

1. **Reconcile.** On a sweep page through every authorized company's projects separately. After a change, check the affected project immediately. Resume interrupted scans at the saved cursor and count unseen rows as unverified.
2. **Check eligibility.** Match company, CEO, project and repository IDs. Respect pauses, cancellations, archives, explicit holds, fixtures and backlog. Hold ambiguous mappings. Confirm lifecycle and capacity again at handoff.
3. **Keep one rolling goal per eligible project.** Reuse its stable project reference. Preserve existing business goals and their order in [goalIds](https://docs.paperclip.ing/reference/api/goals-and-projects/). If authorized and missing, create once, re-read before appending, then verify the goal, owner and project links. After a timeout reconcile before writing again.
4. **Select a milestone.** Compare real journeys, incidents, adoption and stakeholder needs. Rank improvements by user impact, confidence, effort and risk. Start with outages, integrity and owner requests. Give the oldest ready projects capacity before adding discretionary workers elsewhere. Record why a ready project waits over 15 minutes.
5. **Control spend.** Check current company, project, agent and provider caps including pending usage and reservations. Apply the tightest limit even if enforcement is off. Withhold paid work if exposure cannot be bounded.

## Decide from evidence

| Observation | CEO action |
| --- | --- |
| Existing issue, lease, checkout, queued run or coalesced [routine](https://docs.paperclip.ing/guides/projects-workflow/routines/) | Follow the original owner and wake. Check for an actual start and recent useful action. Never create a parallel replacement. |
| Stale or contradictory signals | Check the active writer, dependencies, admission, budgets and scheduled retry. Verify expiry and fence the old writer before reassignment. Use a configured [task watchdog](https://docs.paperclip.ing/guides/projects-workflow/task-watchdogs/) only within its issue tree. |
| Ready without an owner | Match project, milestone and base revision. Delegate one whole OpenSpec change through atomic checkout. On conflict yield. Run independent changes concurrently and reserve review capacity. |
| Blocked | Record one escalation with owner, next action and retry signal. Advance unrelated work. Retry only when the evidence changes. |
| Only closed tickets or a successful exit | Verify the result independently at the destination. Keep unresolved acceptance criteria open. Closed intake is history. |
| Verified milestone | Save revision, release, evidence and measured effect. Close the milestone, retain the goal and select its next outcome. If further work lacks value, record a review date and restart signal. |

Checkpoint the current milestone, owner, issue, run, last verified effect, next action and due time in Paperclip. Report coverage, queued work, fresh execution, blocked work and verified delivery separately. On restart read the record and reconcile live state before acting.

## Shorten UI review time

- **First handoff.** Identify one user outcome, homepage-to-result steps, failing state, baseline, target, affected routes and acceptance checks. Attach redacted desktop and mobile captures. Verify current Figma approval wherever required before implementing the design.
- **Reuse first.** Find the component and interaction states in ui.theme.tools or Storybook. Change reusable behavior in theme.tools and consume the published library in the product. Keep product-specific composition thin.
- **Short feedback loop.** Reproduce the failing journey first. In the isolated [workspace](https://docs.paperclip.ing/guides/projects-workflow/workspaces/), run affected stories, component checks and the focused browser journey concurrently where independent. Share one reviewable preview through the authorized route. Keep credentials and signed links private.
- **Review the same candidate.** Check the real journey at 320, 375, 768, 1024, 1440 and 1920 px. Cover keyboard, focus, contrast, responsive layout, loading, empty, failure, retry, success and other applicable states. Pair before and after captures with assertions. Obtain independent visual review for meaningful changes. Return precise findings to the owner.
- **Measure delivery.** Track ready-to-preview time, review wait, rework and time to verified production. Reuse results only for unchanged inputs. Preserve all release gates, serialize integration, then verify the serving revision, browser outcome and persistence after reload.
