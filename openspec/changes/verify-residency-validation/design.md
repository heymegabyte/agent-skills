## Evidence boundary

All six regression groups failed against the previous CLI. The replacement checks explicit local declarations. A stale or fabricated inventory can still pass. Verify live resource identity and jurisdiction independently before deployment. The simple TOML editor assumes a single writer and skips unsupported syntax. No account was accessed.

## Section review

### bin/validate-data-residency.mjs

- Lines 1–21. Keep local scope and exit codes visible. Use the bundled parsers. [Node process](https://nodejs.org/api/process.html) [JSONC parser](https://github.com/microsoft/node-jsonc-parser) [smol-toml](https://github.com/squirrelchat/smol-toml)
- Lines 22–42. Validate flags once and emit one complete record per line. [Node utilities](https://nodejs.org/api/util.html) [Node process](https://nodejs.org/api/process.html)
- Lines 43–66. Reject syntax errors and decoded duplicate keys before inspecting the parsed document. Preserve comments and URL text. [JSONC parser](https://github.com/microsoft/node-jsonc-parser) [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259) [TOML tables](https://toml.io/en/v1.0.0)
- Lines 67–83. Distinguish absent policy from unreadable policy. Use an ID to jurisdiction inventory. [Node file system](https://nodejs.org/api/fs.html) [D1 database metadata](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/get/)
- Lines 84–101. Walk root and named environments independently and check binding identity. [Wrangler environments](https://developers.cloudflare.com/workers/wrangler/environments/) [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/)
- Lines 102–110. Compare the bucket declaration with the intended jurisdiction. [R2 data location](https://developers.cloudflare.com/r2/reference/data-location/) [R2 buckets](https://developers.cloudflare.com/r2/buckets/create-buckets/)
- Lines 111–125. Look up both D1 targets. A binding field cannot move a database. [D1 binding](https://developers.cloudflare.com/d1/get-started/) [D1 data location](https://developers.cloudflare.com/d1/configuration/data-location/) [D1 database metadata](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/get/)
- Lines 126–149. Map only simple R2 array headers and compare the full reparsed result before writing. [TOML tables](https://toml.io/en/v1.0.0) [smol-toml](https://github.com/squirrelchat/smol-toml) [Node utilities](https://nodejs.org/api/util.html)
- Lines 150–161. Treat EOF as a declined edit. Require explicit CI jurisdiction. [Node readline](https://nodejs.org/api/readline.html) [Node utilities](https://nodejs.org/api/util.html)
- Lines 162–178. Resolve the project policy first and require one unambiguous configuration. [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/) [Node file system](https://nodejs.org/api/fs.html)
- Lines 179–191. Dry runs take precedence. Check the source again before saving and reread the result. [Node file system](https://nodejs.org/api/fs.html) [R2 data location](https://developers.cloudflare.com/r2/reference/data-location/)
- Lines 192–208. Report unresolved findings after edits and allow output to drain. [Node process](https://nodejs.org/api/process.html) [Node subprocesses](https://nodejs.org/api/child_process.html)

### tests/residency-validation.test.mjs

- Lines 1–31. Exercise the actual CLI in disposable directories with no provider environment. [Node subprocesses](https://nodejs.org/api/child_process.html) [Node file system](https://nodejs.org/api/fs.html) [Node tests](https://nodejs.org/api/test.html)
- Lines 32–42. Preserve text inside strings and detect nested bindings. [JSONC parser](https://github.com/microsoft/node-jsonc-parser) [Wrangler environments](https://developers.cloudflare.com/workers/wrangler/environments/)
- Lines 43–52. Reject ambiguous syntax, invalid shapes and escaped duplicates. [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259) [TOML tables](https://toml.io/en/v1.0.0)
- Lines 53–65. Exercise option precedence, explicit opt-out and rejected arguments. [Node utilities](https://nodejs.org/api/util.html) [Node assertions](https://nodejs.org/api/assert.html)
- Lines 66–76. Negative controls separate binding declarations from recorded D1 and preview targets. [D1 data location](https://developers.cloudflare.com/d1/configuration/data-location/) [D1 database metadata](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/get/)
- Lines 77–99. Check the complete parsed file and retain line endings, adjacent tables and outstanding findings. [smol-toml](https://github.com/squirrelchat/smol-toml) [Node assertions](https://nodejs.org/api/assert.html)
- Lines 100–108. Require explicit CI intent and preserve a conflicting jurisdiction. [R2 data location](https://developers.cloudflare.com/r2/reference/data-location/) [Node tests](https://nodejs.org/api/test.html)

### rules/data-residency-by-default.md

- Lines 1–33. Route documented Wrangler formats to the policy. [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/)
- Lines 34–37. Keep EU jurisdiction as a proposed internal default. Require approval before creating resources. [D1 data location](https://developers.cloudflare.com/d1/configuration/data-location/) [R2 data location](https://developers.cloudflare.com/r2/reference/data-location/)
- Lines 38–45. Distinguish database and bucket restrictions, namespace IDs, distributed caches and request processing. [D1 data location](https://developers.cloudflare.com/d1/configuration/data-location/) [R2 data location](https://developers.cloudflare.com/r2/reference/data-location/) [Durable Objects](https://developers.cloudflare.com/durable-objects/reference/data-location/) [Workers KV](https://developers.cloudflare.com/kv/concepts/how-kv-works/) [Regional Services](https://developers.cloudflare.com/data-localization/regional-services/)
- Lines 46–52. Replace automatic US or EU legal conclusions with transfer and workload reviews. [EDPB transfers](https://www.edpb.europa.eu/sme-data-protection-guide/international-data-transfers_en) [HHS cloud guidance](https://www.hhs.gov/hipaa/for-professionals/special-topics/cloud-computing/index.html)
- Lines 53–59. Review processing, retention, applicable terms and individual rights. [EDPB principles](https://www.edpb.europa.eu/sme-data-protection-guide/data-protection-basics_en) [Cloudflare terms](https://www.cloudflare.com/cloudflare-customer-dpa/) [EDPB rights](https://www.edpb.europa.eu/sme-data-protection-guide/respect-individuals-rights_en)
- Lines 60–63. Connect project approval with the operational checks. [D1 data location](https://developers.cloudflare.com/d1/configuration/data-location/) [R2 data location](https://developers.cloudflare.com/r2/reference/data-location/)

### reference/data-residency-by-default.md

- Lines 1–4. Require a confirmed decision before applying examples. [D1 data location](https://developers.cloudflare.com/d1/configuration/data-location/) [R2 data location](https://developers.cloudflare.com/r2/reference/data-location/)
- Lines 5–16. Keep provisioning and inspection distinct. Verify the database UUID and jurisdiction using provider metadata. [Wrangler D1](https://developers.cloudflare.com/workers/wrangler/commands/d1/) [D1 database metadata](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/get/) [Wrangler R2](https://developers.cloudflare.com/workers/wrangler/commands/r2/)
- Lines 17–32. Bind the database by ID and name the bucket jurisdiction explicitly. [D1 binding](https://developers.cloudflare.com/d1/get-started/) [R2 data location](https://developers.cloudflare.com/r2/reference/data-location/) [Wrangler environments](https://developers.cloudflare.com/workers/wrangler/environments/)
- Lines 33–39. Use the restricted namespace for object lookups. [Durable Objects](https://developers.cloudflare.com/durable-objects/reference/data-location/)
- Lines 40–49. Store only the local ID to jurisdiction mapping needed by this check. [D1 database metadata](https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/get/) [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259)
- Lines 50–57. Document supported inputs, overrides, repair limits and exit conventions. [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/) [Node utilities](https://nodejs.org/api/util.html) [Node process](https://nodejs.org/api/process.html)
- Lines 58–62. Replace the local export shortcut with a reviewed migration and integrity check. [D1 migration](https://developers.cloudflare.com/d1/best-practices/import-export-data/) [D1 data location](https://developers.cloudflare.com/d1/configuration/data-location/)
