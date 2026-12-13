## Why

The gateway only scans numbered categories, making packaged skills and unnumbered root skills invisible. Its response formatter flattens Markdown and its heading parser treats examples as sections. Clients can retrieve a different document from the one they found when names collide.

## What Changes

Cover named packages and their references while skipping mirrored symlinks. Give search results an unambiguous load path, preserve Markdown structure, and align full and incremental indexing. Verify representative loads over stdio, plus repeatable local tests. High priority for clients using the gateway for progressive disclosure. No new service dependencies.
