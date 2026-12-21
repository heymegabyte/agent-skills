## Boundaries

- Run the existing Python reporter with JSON and local-only flags under the existing timeout. The standalone full report retains GitHub workflow history.
- Validate the report version, derived marker, clock, service identities and states. Fail on a reported outage. Keep missing or ambiguous observations unverified.
- Use the probe start time for the aggregate clock. Require the generated timestamp to fall within the command interval.
- Emit fixed summaries without raw output. This probe covers the gateway and reported runners. It cannot attest workflow schedules, provider access or missing inventory.

## Verification

- Execute an isolated synthetic reporter to check argument selection and nonzero, malformed, unknown, healthy and adverse outcomes.
