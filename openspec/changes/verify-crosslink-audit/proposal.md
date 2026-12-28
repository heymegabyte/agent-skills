## Why

The gate advertises numbered skill entry points but omits them. It accepts directories in place of Markdown files, drops backtick-wrapped targets and mistakes some code for links. A forced exit can truncate piped JSON.

## What changes

Build a shared, deterministic index from real repository entries. Parse visible wiki references once per source. Preserve the human summary and the doctor JSON contract. Return a distinct failure for invalid invocation and incomplete discovery.

## Impact

A direct correction to the existing local CI gate. No network access, additional packages or installed file changes. Resolution is by file or directory. Heading validation stays outside this audit.
