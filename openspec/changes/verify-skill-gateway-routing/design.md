## Public entry point

- The local CLI imports the built gateway entry point. [ECMAScript exports](https://www.typescriptlang.org/docs/handbook/modules/reference.html#the-module-syntax) let it reuse the router through that entry point without starting a second server.
- The [MCP tool discovery contract](https://modelcontextprotocol.io/specification/2025-11-25/server/tools#listing-tools) makes the manifest authoritative for this gateway. Derive its tool count and names from the three registered tools.
- [MCP stdio](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#stdio) reserves server output for protocol messages. Keep the local routes as CLI helpers. A synthetic catalog tests both commands and a path-based load.

## Catalog and role selection

- The catalog has 21 namespace hints and 99 key tool references. Check every local ID, namespace, role reference and tool signal. External names and counts are advisory. Availability requires discovery on the selected host.
- Resolve a role only if the pack is an [own property](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn). Normalize spaces and case before lookup.
- [Unicode letter, mark and number classes](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape) and [NFC normalization](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize) keep embedded short terms out of longer words. Treat separators as spaces so a pull request matches the hyphenated phrase.
- The standalone matcher uses direct server, keyword, tool and optional role signals. In task plans each selected intent also supplies weak server hints below a role match. Cap results explicitly because [negative slice indices](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/slice) retain unrelated rows.

## Intent and output

- Rank matched intent domains by number of terms. [Stable sorting](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort#sort_stability) preserves catalog order on ties. Use the same top three domains for gates and recommendations.
- Require an explicit Square signal for payments. Avoid treating a POST request as publishing. These are routing heuristics. The plan cannot determine intent from negation or prove that a quality gate passed.
- The [skill directory layout](https://agentskills.io/specification#directory-structure) places SKILL.md at the skill root. Bind numbered category names to their own file and supply the exact path to both loaders.

## Verification

Run `npm ci --ignore-scripts` and `npm test` in the gateway package under Node 24. The [Node test runner](https://nodejs.org/docs/latest-v24.x/api/test.html) exercises the compiled module. No external provider, live connection, or actual deployment is part of the test.
