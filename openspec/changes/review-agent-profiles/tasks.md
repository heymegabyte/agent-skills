## 1. Verify roles

- [x] 1.1 Inventory YAML, links, sections, aliases and role boundaries.
- [x] 1.2 Run negative checks and fix stale routes and misleading guidance.
- [x] 1.3 Verify tools, models, policy, tests and OpenSpec.

## Verification and limits

- Parsed 55 Markdown paths, including six intentional symlinks to 49 unique profiles. Scanned all 496 headings and bodies for routing, local paths and recurring authority language. This is a structural sweep plus targeted research, not independent validation of every domain assertion or every runbook.
- All four checks in `python3 tests/agent-profiles.test.py` passed after 92 failing baseline subtests. The 116 remaining preload entries across canonical files resolve to named skills in both the shared source and portable mirror.
- Confirmed the original model, fallback, effort, PACE channels, tool lists, memory, isolation and MCP fields match the baseline. Both Bash 5 agent routing and fallback checks returned zero drift. Git whitespace and strict OpenSpec checks passed.
- Replaced obsolete fleet routing with relevant existing skills or direct shared guidance. The shared blog and Paperclip guides remain body references because the portable mirror lacks those entries. Removed unresolved automatic preloads on appsec, dependency-auditor and security-reviewer without expanding those roles. No live invocation, hosted authorization check or credential access was performed.
- Moved 26 prose prohibitions into role instructions. Removed automatic permission bypass on CEO and deploy-verifier. Host enforcement remains provider-specific. Tool names and denials must also be configured in provider-native adapters.
