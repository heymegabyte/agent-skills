# Separate historical reports from verified rounds

- The previous loop ran fixed maintenance before scoring and assigned success from embedded data.
- Preserve the 465 historical score references without replay. Make the CLI read-only.
- Give authorized owners an isolated API for scoring, applying and independently checking current work.
- Scope includes both CLI paths, the prompt, skill guidance and offline tests. No host changes.
