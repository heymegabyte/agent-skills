## Decisions

Split deterministic scoring from the SDK client. Use actual response headers and exact path positions for retrieval. Keep the original Git safety query and improve the indexed rule introduction because the search index omits the body.

## Section review and sources

### mcp-servers/skills-gateway-mcp/evals/run-golden-evals.mjs

- Lines 1–30 declare three local suites and the CLI output contract. [MCP transports](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) reserve the server's standard output for protocol messages.
- Lines 31–56 check the listing, call tools and obtain a separate full document. [JavaScript finally](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/try...catch) protects cleanup even on connection or listing failures.
- Lines 57–68 resolve the gateway's own SDK through [createRequire](https://nodejs.org/api/module.html#modulecreaterequirefilename). The [SDK transport](https://github.com/modelcontextprotocol/typescript-sdk/blob/v1.x/src/client/stdio.ts) supplies default inherited variables. The only override is the catalog root.
- Lines 69–84 write human or JSON output with [process.exitCode](https://nodejs.org/api/process.html#processexitcode) to let buffered output finish.

### mcp-servers/skills-gateway-mcp/evals/golden-scorer.mjs

- Lines 1–49 check case identity, mode, input and assertion types before connecting. [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) separate discovery and execution. Invalid tool arguments must still reach the gateway in rejection cases.
- Lines 50–62 read text blocks and extract paths from gateway hit headers. [Ranking evaluation](https://www.elastic.co/guide/en/elasticsearch/reference/current/search-rank-eval.html) uses target documents within a cutoff.
- Lines 63–81 enforce listing limits, nonblank text, character budgets and the [MCP error indicator](https://modelcontextprotocol.io/specification/2025-11-25/server/tools). Omission means success.
- Lines 82–98 score the [ranked retrieval](https://www.elastic.co/guide/en/elasticsearch/reference/current/search-rank-eval.html) and compare the section header and excerpt to a complete local result. A paginated baseline fails because this fixture fits one page.

### mcp-servers/skills-gateway-mcp/evals/skills-gateway-budget.json

- Lines 1–17 bound [tool listing and search content](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) by serialized string length. These limits measure JavaScript code units and make no tokenizer guarantee.
- Lines 18–32 require a strictly shorter section and a minimum [text result](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 33–42 require the gateway's specific [argument validation error](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) for an excessive result limit.

### mcp-servers/skills-gateway-mcp/evals/skills-gateway-golden.json

- Lines 1–18 preserve exact file selection and [tool discovery](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 19–42 check [ranked identities](https://www.elastic.co/guide/en/elasticsearch/reference/current/search-rank-eval.html) for natural language and slug queries, and a successful empty search.
- Lines 43–58 distinguish a section from an unknown skill using the [tool error contract](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 59–84 check the exact rule, rule-only output and unknown-key [validation failure](https://modelcontextprotocol.io/specification/2025-11-25/server/tools). Removed the obsolete slash command.

### mcp-servers/skills-gateway-mcp/evals/skills-gateway-retrieval.json

- Lines 1–24 identify the Stripe billing guide, accessibility auditor and internationalization guide within the first three [ranked results](https://www.elastic.co/guide/en/elasticsearch/reference/current/search-rank-eval.html).
- Lines 25–45 identify the design token guide, production delivery rule and filtered review agent in the [top five](https://www.elastic.co/guide/en/elasticsearch/reference/current/search-rank-eval.html).
- Lines 46–62 require the Git safety rule in the first three and preserve a successful [tool response](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) with a recovery hint for an unrelated query.

### rules/fleet-secret-handling.md

- Lines 1–9 surface the existing [secret handling guidance](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) in the first paragraph used by the index. The original introduction omitted the Git boundary.
- Lines 10–15 retain restrictions on [workflow environment handling](https://docs.github.com/en/actions/reference/security/secure-use) and process scope.
- Lines 16–20 preserve [rotation and incident response](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) and the canonical links. No host operations run during this evaluation.

### tests/gateway-golden.test.mjs

- Lines 1–20 load the actual suites with the [Node test runner](https://nodejs.org/api/test.html) and check malformed and duplicate definitions without importing the SDK.
- Lines 21–38 exercise [MCP result](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) failures, unrelated path mentions and excess hits.
- Lines 39–56 reject equal or unrelated section baselines and false [ranked matches](https://www.elastic.co/guide/en/elasticsearch/reference/current/search-rank-eval.html) inside rule prose.
- Lines 57–65 verify [listing and response](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) budget boundaries.

## Verification

- The previous runner reported 23 passes. Exact path checks reproduced 22 passes because the Git query missed the intended rule.
- After the introduction change, all 23 stdio cases passed in both output modes, along with 52 gateway tests and six independent scorer tests.
