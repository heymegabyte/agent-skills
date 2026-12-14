# skills-gateway-mcp

An MCP server that indexes every skill, rule, agent, and command in this plugin
behind 3 meta-tools. Instead of loading ~50K+ tokens of descriptions and rule
frontmatter before the user types, a client pays ~0.4K tokens for the tool
schemas and then loads exactly one skill on demand.

Pattern: [mcpzip](https://github.com/hypercall-public/mcpzip) — aggregate N tools
into a few meta-tools.

## Tools

| Tool | Purpose |
| --- | --- |
| `search_skills(query, kind?, max_results?)` | Ranked full-text search across skills, rules, agents, and commands. Returns short summaries plus the exact `name` to pass to `load_skill`. |
| `load_skill(name, sections?, cursor?)` | Load by name or indexed path. Results are capped at 60,000 characters. Use `sections` for individual ATX headings (levels 1–6) and their subsections. Repeated titles return all matching sections in document order. Full loads preserve body whitespace after the metadata delimiter. Unknown names fail with `isError: true` and a "did you mean" hint. |
| `find_rule(topic, max_results?)` | Authoritative rule text for a topic. Returns rule files only, so a doctrine question never yields a skill. |

Inputs are Zod `.strict()` schemas: an unknown key or an out-of-range
`max_results` is an error, not a silent clamp.

### Continue a long result

- Each response stays within 60,000 UTF-16 code units. Short results retain their existing format.
- Repeat the same name and sections with `cursor` set to `structuredContent.nextCursor`. Text clients can read the final `<!-- next_cursor=… -->` marker.
- Strip that marker and its two preceding newlines before concatenating pages. Stop when the cursor is absent. Restart if the selected content changes.

## Token budget

The reviewed catalog contains 534 documents. The three tool definitions cost about
400 tokens, and a sample turn with one five-hit search costs about 864. These
estimates use four bytes per token. See the [benchmark](./mcp-server/TOKEN-BUDGET.md)
for assumptions and the cost of loading actual content.

From `mcp-server/`, run

```bash
npm ci
npm run build
npm run measure:json
npm test
node ../evals/run-golden-evals.mjs
```

## What gets indexed

- Numbered skill directories, root packages containing `SKILL.md`, and packages in `skills/<slug>/`.
- Markdown references nested within those trees and Markdown under `rules/`, `agents/` and `commands/`.
- Real directories only. A public `skills/<slug>/` package takes precedence over a nested copy under another package’s `skills/` directory.

Use the exact path returned by search to distinguish documents sharing a name.
Heading extraction ignores fenced examples and preserves Markdown line breaks.

## How the index works

`src/index-builder.ts` walks the plugin root, parses frontmatter without a YAML
dependency, and stores a **body-free** entry per file: name, aliases, path,
description, first-paragraph summary, heading list, size, and mtime. The
serialised index is cached at `<root>/.skills-gateway-index.json`; the cache is
validated against a fresh scan of indexed metadata on startup.

`src/search.ts` scores discrete fields with fixed weights (name 60, path 20,
description 10, tags/headings 4), requires half the query tokens to match, and
applies explicit tiebreaks: a direct name hit, then a numbered-directory slug
hit ranking that folder's `SKILL.md`, then priority-1 rules, then `SKILL.md`
files over their siblings. A small acronym table maps `a11y`, `i18n`, `cwv`,
`pseo`, and friends onto their long forms in both the query and the haystack.

`src/index.ts` is the MCP wiring. It returns `isError: true` for every failure
and a normal empty result for a search miss, so a client can retry rather than
treat a miss as a crash. It serves from a live index (`GatewayView`), so a
re-index is visible to the next tool call without a restart.

## Incremental re-indexing

`src/watcher.ts` watches the plugin root and folds changes into the running
index — an edited skill, a new `rules/*.md`, or a `git pull` lands without a
server restart.

- Debounced (200 ms), so a branch switch that rewrites 40 files costs one pass.
- Edits to known references usually re-read one file. Package markers, unknown
  layouts and directory changes trigger a fresh scan.
- A single-file rename arrives as a create at the **new** path only, so the
  directories an event touches are swept for entries whose file no longer
  exists. Without that sweep the old name keeps answering `search_skills` with
  text that is gone.
- An editor save (write temp, rename over the target) and a rapid write burst
  are collapsed by the debounce into one settled rebuild with the final content.
- `node_modules`, `.git`, `dist`, and dot-directories are ignored.
- The refreshed index is written back to the on-disk cache, so the next cold
  start is a cache hit.
- If the platform refuses recursive watching, it falls back to non-recursive
  watches over the indexed directories. A watch failure never fails a tool call.

## Configuration

| Variable | Default | Effect |
| --- | --- | --- |
| `SKILLS_GATEWAY_ROOT` | four levels above `dist/` | Plugin root to index. Set it for tests or a vendored copy. |
| `SKILLS_GATEWAY_NO_CACHE` | unset | `1` skips the on-disk index cache. |
| `SKILLS_GATEWAY_WATCH` | enabled | `0` disables incremental re-indexing (index is built once at startup). |

## Client configuration

```json
{
  "mcpServers": {
    "skills-gateway": {
      "command": "node",
      "args": ["/path/to/agent-skills/mcp-servers/skills-gateway-mcp/mcp-server/dist/index.js"]
    }
  }
}
```

Remove the eager skill/rules/agents loading from the client so the gateway is
the only path to that content.
