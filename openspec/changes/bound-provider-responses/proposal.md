## Why

Seven hardened servers forward upstream error bodies, stringify exceptions and clear their deadlines before reading responses. Their offline tests require some of these disclosures.

## What changes

- Prioritize protecting the 325 active tools while preserving request construction and successful JSON.
- Use the forge response helper, byte limits, fixed validation errors and deadlines through body reads.
- Update client guidance and expected public results. Retain upstream fixture data to detect leaks.
- PostHog has a separate adapter and error contract. Legacy server pairs require a separate compatibility review.
