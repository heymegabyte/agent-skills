# Browser operating layer

## Before opening a browser

- Define the user task, role, environment, allowed origins and expected outcome. Confirm the account and tenant.
- Use an isolated synthetic tenant for writes. Disable real deliveries and charges. Keep production checks within granted authority.
- Verify dependencies, the running release and supported browser capabilities. Mark missing prerequisites as blocked.

## Choose the session

- Use the configured Cloudflare Browser Run or Browserbase environment for hosted journeys. Identify local replays separately.
- Use a user-connected browser only with explicit permission for the task and tab. Never grant access to unrelated tabs.
- Start independent scenarios in clean contexts. Respect site restrictions, expiry and revocation.
- Stop the affected action for interactive sign-in, consent, MFA or CAPTCHA. Let the human complete it privately.
- Verify the resulting tenant and role before continuing. Never export personal authentication state to another runner.

## Exercise the journey

1. Start at the homepage and navigate as the intended user. Verify the available controls, labels and keyboard focus.
2. Track the previous state, action and observed state. Include dialogs, selected records, frame context, data state and flags.
3. Wait for meaningful UI conditions. Verify both the visible result and its persistence after reopening.
4. Exercise a negative control. Confirm the verifier catches a missing result under the same conditions.
5. Record the actual runner, revision, sanitized test identifier, viewport, outcome and any skipped step.

## Review and close

- Capture only permitted evidence. Exclude sensitive screens and credentials. Treat traces, logs and screenshots as private.
- Restrict viewers, review artifacts before sharing and apply the project retention period. Record sanitized summaries in the ledger.
- Give the owning agent a reproducible failure path. After repair, replay the original journey and review the changed state.
- Remove only run-owned fixtures and temporary sessions. Leave human browser tabs and unrelated projects intact.
