# Identify generated mirrors before modifying files

Inspect the opening metadata and the first body block, preserving LF and
CRLF input. Require the generator source field and banner for destructive
operations. Treat ambiguous expected paths as conflicts before publishing
any writes. Leave unrecognized retired paths alone.

The policy updater handles authored sources independently. Only the
mirror directory can contain a generated exemption. Preserve the legacy
banner-only mirror when checking policy without granting permission to
overwrite it. Examples and frontmatter descriptions have no authority.

Use temporary repositories for collision and deletion tests. The marker
is a format check for accidental edits, not proof of who wrote the file.
