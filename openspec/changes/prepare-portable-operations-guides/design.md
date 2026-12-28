## Decisions

- Calculate burn for one observation window at a time. Require valid inputs and distinguish empty windows from zero errors.
- Separate request-local variables, staleness-tolerant data and strict per-identity counters. Exercise a single SQLite write for each admission.
- Keep transactional mail behind a domain boundary. Record acceptance and delivery separately. Prefer short-lived credentials and document rotation for unavoidable long-lived keys.

## Verification

Run the isolated TypeScript examples with synthetic data and SQLite. Verify thresholds, empty traffic, flag states, rate limits, window rollover and missing vendor receipts. Check guide formatting and portable examples offline.
