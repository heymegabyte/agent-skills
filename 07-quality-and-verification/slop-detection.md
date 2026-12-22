---
name: "Slop Detection"
version: "2.0.0"
updated: "2026-12-21"
description: "Check staged public copy for placeholders and review unsupported claims in the rendered product."
---

# Slop Detection

## Check staged copy

Use this Bash check from the repository root in the existing Lefthook workflow. Adapt the tracked publication paths to the project. Include a separate coverage check so missing content cannot qualify a release.

```bash
#!/usr/bin/env bash
set -euo pipefail
if git grep --cached -I -i -l -F -e 'lorem ipsum' -e 'your company here' -e 'sample text' -- public/ content/; then
  printf '%s\n' 'Review placeholder copy in the listed files.' >&2
  exit 1
else
  status=$?
  if (( status != 1 )); then exit "$status"; fi
fi
```

This scans all matching indexed text, including existing files. Test paths with spaces, a partially staged edit in both directions and an invalid repository. Check the release artifact independently because hooks can be skipped.

## Review published content

- Keep one versioned registry of confirmed placeholders, empty destinations and unfinished template markers. Test genuine failures alongside legitimate examples, translated copy and quoted samples.
- Search rendered routes, metadata, social previews, email and structured data. Keep diagnostics to path, locale, field and rule ID. Resolve every confirmed placeholder.
- Review vague superlatives and repeated wording in context. Replace them with a concrete outcome, evidence and next action. Preserve required caveats and disclosures.
- Answer the reader's question directly. Verify figures, dates and citations against their sources. Structured data must describe visible content. Avoid promising search placement or a fixed citation rate.
- Scope exceptions to specific examples with an owner and reason. Recheck them when copy changes. Run the same checks through the approved release workflow.
