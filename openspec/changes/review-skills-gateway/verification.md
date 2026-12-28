# Gateway review evidence

## Scope and sources

- Reviewed package discovery, indexing, aliases, heading extraction, cache identity, live updates, search, tool handlers, measurement, unit and stdio tests, README and budget. The [Agent Skills format](https://agentskills.io/specification) and [client discovery guidance](https://agentskills.io/client-implementation/adding-skills-support) informed marker detection and deterministic duplicate handling. Public packages take precedence over nested mirrors in this repository.
- Used [Node 24 filesystem guidance](https://nodejs.org/docs/latest-v24.x/api/fs.html) for directory entries and watcher paths, and [crypto hashing](https://nodejs.org/docs/latest-v24.x/api/crypto.html) for metadata digests. Watch support depends on the filesystem.
- Used CommonMark guidance for [ATX headings](https://spec.commonmark.org/0.31.2/#atx-headings) and [fenced blocks](https://spec.commonmark.org/0.31.2/#fenced-code-blocks). The parser targets these constructs and does not implement all CommonMark nesting.
- Checked the [MCP tool contract](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) for schemas and errors and [Node test guidance](https://nodejs.org/docs/latest-v24.x/api/test.html) for test execution. Kept the original three tools.

## Local checks

- Initial real-package lookup and deep heading tests failed before changes. The previous index contained 490 documents and 23 skill markers. Updated discovery found 534 documents and 48 markers. Every marker ranked first for its frontmatter name in a full-catalog search.
- From mcp-server, npm test passed 39 tests. SKILLS_GATEWAY_NO_CACHE=1 SKILLS_GATEWAY_WATCH=0 node ../evals/run-golden-evals.mjs passed 23 stdio cases, including a path with preserved Markdown spacing. Watcher tests ran separately in the unit suite.
- node dist/measure.js --json measured 1,495 bytes of tool definitions and 8,826 bytes for an actual skill load. Token counts are estimates.
- Coverage is local to this gateway. No provider sessions or remote services were tested. No independent per-section research was performed on the indexed skill bodies, dependency lockfile or generated files.
