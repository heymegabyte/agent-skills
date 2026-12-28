# Preserve edited skills and generated MCP servers

- Render into memory before checking all destinations. Preserve identical bytes and require explicit --overwrite for changed regular files.
- Assume exclusive access to a trusted workspace and its parents. Checks cannot prevent concurrent path swaps.
- Replacement uses sibling files. A disk failure can leave earlier files updated. Obsolete files remain for manual review.
- The optional audit scaffold needs application wiring. Exercise it offline with a simulated database. Existing deployments remain unchanged.

## Section review

### bin/forge-skill-from-openapi.mjs

- Lines 1–24. Keep optional dependencies lazy. [nodejs.org](https://nodejs.org/api/module.html).
- Lines 25–85. Inspect links and inode collisions before exclusive creation or sibling replacement. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 86–126. Reject repeated options before resolving destinations. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 127–160. Decode input bytes strictly. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 161–196. Resolve optional YAML support separately from parsing. [github.com](https://github.com/nodeca/js-yaml).
- Lines 197–236. Unescape local reference keys before lookup. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc6901).
- Lines 237–276. Resolve path items and server variable defaults. [spec.openapis.org](https://spec.openapis.org/oas/v3.1.1.html).
- Lines 277–323. Retain bounded type generation for nested schemas. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html).
- Lines 324–376. Separate response media, request bodies and parameters. [spec.openapis.org](https://spec.openapis.org/oas/v3.0.4.html).
- Lines 377–407. Review shell examples for repeated placeholders. [curl.se](https://curl.se/docs/manpage.html).
- Lines 408–495. Keep operation instructions separate from skill metadata. [agentskills.io](https://agentskills.io/specification).
- Lines 496–537. Inspect schema examples and bounded expansion. [spec.openapis.org](https://spec.openapis.org/oas/v3.1.1.html).
- Lines 538–566. Validate version dates before saving any command. [developer.squareup.com](https://developer.squareup.com/docs/build-basics/versioning-overview).
- Lines 567–660. Compile generated types and client methods together. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html).
- Lines 661–720. Use portable maintenance instructions without checkout paths or dates. [agentskills.io](https://agentskills.io/specification).
- Lines 721–802. Review tool fields and runtime schema generation together. [zod.dev](https://zod.dev/api).
- Lines 803–887. Check fetch parameter placement and body restrictions. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/RequestInit).
- Lines 888–951. Exercise the stdio entry point. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/basic/transports).
- Lines 952–1044. Exercise HTTP scaffold generation separately. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/basic/transports).
- Lines 1045–1104. Preserve configuration when a generated target conflicts. [developers.cloudflare.com](https://developers.cloudflare.com/workers/wrangler/configuration/).
- Lines 1105–1167. Document explicit regeneration for tool servers. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/server/tools).
- Lines 1168–1226. Keep rate limiting an optional scaffold. [developers.cloudflare.com](https://developers.cloudflare.com/durable-objects/).
- Lines 1227–1299. Isolate serialization and database errors from the tool outcome. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 1300–1335. Filter nested credential keys before recording a fingerprint. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 1336–1359. Treat migration SQL as a planned output. [developers.cloudflare.com](https://developers.cloudflare.com/d1/reference/migrations/).
- Lines 1360–1441. Collect both transport variants before writing. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/basic/transports).
- Lines 1442–1505. Disclose skipped operation methods. [spec.openapis.org](https://spec.openapis.org/oas/v3.1.1.html).
- Lines 1506–1545. Reserve explicit tool names before assigning fallbacks. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/server/tools).
- Lines 1546–1616. Save the complete skill plan after client rendering. [nodejs.org](https://nodejs.org/api/fs.html).

### tests/openapi-forge.test.mjs

- Lines 1–34. Isolate generator fixtures. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 35–61. Compare repeated path substitutions across outputs. [spec.openapis.org](https://spec.openapis.org/oas/v3.1.1.html).
- Lines 62–75. Check tool name collisions. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/server/tools).
- Lines 76–97. Check escaped references and invalid input. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc6901).
- Lines 98–108. Keep path variable names distinct. [curl.se](https://curl.se/docs/manpage.html).
- Lines 109–145. Check identical reruns, hand edits and linked files. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 146–166. Block partial MCP output on conflicts. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 167–183. Exercise late version errors and protect source inputs. [developer.squareup.com](https://developer.squareup.com/docs/build-basics/versioning-overview).
- Lines 184–194. Assert method warnings. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/RequestInit).
- Lines 195–206. Compare instructions across workspace locations. [agentskills.io](https://agentskills.io/specification).
- Lines 207–232. Compile audit code and test secret filtering and failure isolation. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).

### tests/mcp-requests.test.mjs

- Lines 1–106. Check adapter tool requests. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/server/tools).
- Lines 107–163. Opt into replacement for a deliberate hardened rebuild. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/latest/basic/transports).
