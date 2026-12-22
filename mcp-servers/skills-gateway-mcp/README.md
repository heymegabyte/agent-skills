# Skills Gateway MCP

Search a local Agent Skills catalog and load the documents you need. The server speaks MCP over standard input and output. It keeps the search index in the server process.

## Build and check

From `mcp-servers/skills-gateway-mcp/mcp-server`, use Node 24 and npm.

```bash
npm ci --ignore-scripts
npm test
node ../evals/run-golden-evals.mjs
npm run --silent measure:json
npm run test:package
```

- `npm test` builds the server and runs the TypeScript suites against the checkout and isolated catalogs.
- The golden suites exercise the built server through a real stdio connection.
- The package check uses npm's offline cache to install a freshly built gateway in a temporary project. Run the initial install with registry access to populate the cache.
- See [measurement details](./mcp-server/TOKEN-BUDGET.md) for the two searches, rule lookup and first page load. Four UTF-8 bytes per token is an estimate. The report excludes transport framing and cannot predict billing.

## Client configuration

Use absolute paths. The gateway package provides the executable. Supply a separate catalog checkout when installing the server outside this repository.

```json
{
  "mcpServers": {
    "skills-gateway": {
      "command": "node",
      "args": ["/path/to/agent-skills/mcp-servers/skills-gateway-mcp/mcp-server/dist/index.js"],
      "env": { "SKILLS_GATEWAY_ROOT": "/path/to/agent-skills" }
    }
  }
}
```

| Variable | Default | Effect |
| --- | --- | --- |
| `SKILLS_GATEWAY_ROOT` | Four levels above the built entry's directory | Directory containing the catalog |
| `SKILLS_GATEWAY_NO_CACHE` | Unset | Set to `1` to skip disk caching |
| `SKILLS_GATEWAY_WATCH` | Enabled | Set to `0` to use the startup snapshot |

Check that the client lists all three tools and can read a known path. Keep required client instructions active. Only remove redundant eager loads after checking the same tasks with the gateway.

## Tools

| Tool | Inputs and behavior |
| --- | --- |
| `search_skills` | Supply `query`, optional `kind` and `max_results` from 1 to 25 (default 8). Use the returned path to distinguish duplicate names. |
| `load_skill` | Supply an indexed path or exact name. Optionally request up to 20 headings in `sections`. Matching ATX headings include subsections, skip fenced examples and retain repeated titles in document order. |
| `find_rule` | Supply `topic` and optionally `max_results` from 1 to 10 (default 3). Only rules qualify. Follow a truncated result with a path-based load. |

- Section titles ignore casing and surrounding spaces. A selected parent includes its children once. Independent titles follow request order, with repeated matches for each title in document order.
- Search misses return a normal response. A missing document or invalid arguments for a known tool produce `isError: true`. An unknown tool returns JSON-RPC error `-32602`.
- Enter nonblank strings and omit unknown fields. A full load preserves body whitespace after the metadata delimiter.
- Load pages fit within 60,000 UTF-16 code units. Repeat the same name and sections with `cursor` set to `structuredContent.nextCursor` (at most 64 characters).
- Text-only clients can remove the final `<!-- next_cursor=… -->` marker and its two preceding newlines before joining pages. Stop when the cursor is absent. Restart if the content changes.

## Index and ranking

- The index includes numbered categories, root skill packages, `skills/<slug>/`, their nested Markdown, and Markdown under `rules/`, `agents/` and `commands/`.
- Public packages take precedence over nested copies. The scanner skips dot directories, dependency trees and build output.
- The YAML reader projects supported frontmatter fields into a compact index with aliases, descriptions, headings, summaries and file metadata. Full document bodies are read on demand.
- Queries use normalized lowercase Unicode text. Exact handles stay addressable. For ordinary queries at least half the distinct retained words must match. Abbreviations such as `i18n` count once even when multiple alternatives match.
- Field weights are 60 for names and aliases, 20 for paths, 10 for descriptions and 4 for indexed terms. Exact names, canonical skill paths and priority-one entries receive additional weight.

## Refresh behavior

The server compares `.skills-gateway-index.json` with a fresh scan at startup. An unreadable or inconsistent cache is rebuilt. Use the no-cache option on a read-only catalog.

The watcher groups nearby changes, updates known entries and rescans when the directory layout changes. If recursive watching is unavailable, it tries individual directory watches. Check stderr for watcher errors and restart after a missed change. File events vary by platform.
