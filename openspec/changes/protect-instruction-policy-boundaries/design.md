# Design

## Decisions

Reserve standalone marker lines for owned text. Count marker candidates before matching the complete pair. Reject stray or inline markers, ambiguous metadata, foreign identities and nested markers in emitted content. Preserve bytes around the exact delimiters including BOM and CRLF. Continue to allow explicit repair of drift inside a recognized block.

Keep source revision checks separate from installed content checks. A valid digest alone cannot identify a safe replacement range. Use one parser in the CLI and global checker, with the latter refusing legacy installation.

## Risks and rollback

An example containing reserved delimiters can prevent projection. Review those cases manually. Test with isolated homes and retain the verified previous canonical file for rollback. Concurrent writers must still coordinate outside this utility.
