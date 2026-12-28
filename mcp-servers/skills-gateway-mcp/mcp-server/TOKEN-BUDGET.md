# Measure the gateway token budget

Use a fixed checkout to compare eager loading with a small set of real gateway
requests. The report reflects the indexed files present at run time. Estimates
use `ceil(UTF-8 bytes / 4)`. Actual model token counts depend on the tokenizer
and text.

## Reproduce the comparison

Run from `mcp-servers/skills-gateway-mcp/mcp-server` with the locked
dependencies and a supported Node version.

```bash
npm ci --ignore-scripts
npm run build
npm run --silent measure:json
node dist/measure.js --json --out=budget.json
npm test
node ../evals/run-golden-evals.mjs
```

- Omit `--json` for readable output. Use `--root=<plugin-root>` for a
  different checkout containing a `rules/` directory.
- Choose a fresh path for `--out`. It writes JSON even in readable mode and
  replaces an existing file. Keep the checkout revision with the report.
- The report includes local paths. Review before sharing. Invalid options,
  file failures or unexpected tool errors produce a nonzero exit.
- In TypeScript, use `await measure(root)`. The in-process SDK client connects
  to a new local server and closes it after sampling.

## Interpret the baselines

- `before.metadata` sums complete rule files and compact JSON of each other
  document’s parsed frontmatter. A missing header contributes the two bytes of
  `{}`.
- `before.allMarkdown` sums full indexed Markdown files. Both baselines
  describe hypothetical client choices.
- `entries.skills` counts indexed skill documents, including references. Use
  `before.heaviest` to find the eight largest entries.
- `after.indexHeldServerSide` describes the compact serialized index. It
  contributes nothing to the response text estimate.

## Interpret the samples

- `after.toolDefinitions` measures compact JSON of the tools array returned by
  `tools/list`.
- `after.probes` records both searches, the rule lookup and the skill load in
  that order. `after.perCall` retains the first sample of each tool.
- Searches request up to five hits for “stripe payments” and “deploy
  cloudflare workers”. The rule request asks for up to three “feature flags”
  results.
- The “architecture-and-stack” load measures the first page. If `hasNextPage`
  is true, the text includes a continuation marker. Additional pages cost
  extra.
- Each sample counts the exact UTF-8 result text once, including headings and
  any truncation notices. Request arguments, JSON-RPC framing, structured
  copies and conversation history are excluded.

## Compare like with like

- `typicalTurnTokens` adds the separately rounded tool definitions and first
  search result. It represents one fixed scenario.
- `tokensSavedPerSession` is the historical field name for metadata tokens
  minus that one scenario. A negative value means the scenario costs more.
- A miss still consumes response text. A primary search miss makes turn
  reductions unavailable. A zero baseline makes that percentage unavailable.
  JSON uses `null`.
- Compare matching queries, hit status and page completeness before reporting
  an improvement. Validate large loads over stdio separately and measure real
  client usage for billing decisions.
