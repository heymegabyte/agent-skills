# Reference validation

**Architect Role:** assigned

Use the repository's existing validation command. Check each direct portable entry, including directory aliases, then check owned Markdown once at the physical source. Avoid following recursive directory aliases. Keep the script dependency-free and limit the link check to local paths. Resolve query strings and fragments separately from filenames. Use the installed copies as comparison evidence and preserve current source changes. Use actual sibling links so a missing directory or renamed file fails the same check as a broken guide.

Check via isolated Node test fixtures with stubbed manifest verification, then run the real command on the review tree. This change needs independent review because generated references and shared installation paths have different constraints.
