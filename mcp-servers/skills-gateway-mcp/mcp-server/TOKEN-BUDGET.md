# Token budget — before and after the skills gateway

Review snapshot of 534 indexed documents including 228 skill documents (48 package markers), 220 rules, 49 agents and 37 commands.

The benchmark estimates tokens as `ceil(bytes / 4)`. Actual tokenizer and transport overhead vary by client.

```bash
cd mcp-servers/skills-gateway-mcp/mcp-server
npm install && npm run build && npm run measure:json
```

## Benchmark snapshot

| Scenario | Bytes | Estimated tokens |
| --- | ---: | ---: |
| Frontmatter plus rule bodies | 1,447,229 | 361,808 |
| All indexed Markdown | 4,518,661 | 1,129,666 |
| Three tool definitions | 1,495 | 374 |
| Typical turn including search | — | 844 |
| Sample find_rule result | 11,918 | 2,980 |
| Sample load_skill for architecture-and-stack | 8,807 | 2,202 |
| Server-side index | 927,436 | 231,859 |

The earlier 43-byte load probe used a directory alias where the benchmark expected
a frontmatter name. It measured a lookup miss. The current probe loads the canonical skill.

## What "before" means

Two baselines are reported because the issue's "~50K tokens" figure depends on how
much a client loads up front, and this repository has grown well past the
20-skill/117-rule shape it was written against.

- **metadata** — each skill, agent, and command contributes its YAML frontmatter
  (`name`, `description`, `priority`, `paths`, `tags`), and every rule contributes
  its whole body because rules are always-eligible. This is the "descriptions
  and rule frontmatter before the user types" shape the issue describes.
- **allMarkdown** — every indexed file in full. This is the hard ceiling a client
  would pay with no gateway at all.

## What "after" means

The 3 tool definitions are the only constant cost. The index is built and held by
the server process; it is never placed in the model's context. A call returns
only that call's result.

`find_rule` is deliberately the most expensive call: it returns the authoritative
rule body, capped at 4,000 characters per rule (about 1,000 tokens), and the
probe measured here is the realistic worst case for a 3-rule answer.

## Large responses and updates

The full PostHog skill alone is about 63,953 estimated tokens. Use section
filters for large documents. Tool text is capped at 60,000 characters.

The watcher swaps the server-side index without sending additional content to
the client. Set `SKILLS_GATEWAY_WATCH=0` to keep the startup snapshot.

## Method

`src/measure.ts` builds the real index and samples local formatters. The stdio
golden tests validate transport behavior separately. Regenerate measurements
after changing the corpus, ranker or tool definitions.
