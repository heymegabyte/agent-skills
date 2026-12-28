## Why

Importing the target inventory runs the generator. Misspelled check flags can write manifests. A missing final policy target can leave earlier files updated despite a failed command. Unchecked policy text and plugin inventories can produce inaccurate release metadata.

## What changes

- Prioritize read-only import and strict modes in the manifest generator. Check every target before the first replacement.
- Verify the checkout root and revision, policy frontmatter, release version and declared skill directories before emission.
- Keep the three existing adapter formats and add disposable repository tests covering failures and successful projections.

## Impact

The default CLI still writes from the source checkout. Verification and listing are read-only. The change uses the existing catalog, managed policy renderer, Git and Node 24. No live client configuration is changed.
