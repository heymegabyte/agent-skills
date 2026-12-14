## Why

Gateway lookup discards text between leading horizontal rules, removes intentional blank lines and fails to recognize CRLF section headings. The existing local comparison repeats the same stripping logic.

## What Changes

Share metadata detection across indexing, measurement and retrieval. Keep original body bytes after the closing delimiter and verify ordinary Markdown, Windows line endings and full responses.
