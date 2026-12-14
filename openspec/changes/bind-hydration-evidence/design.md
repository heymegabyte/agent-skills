# Readiness contract

- Keep [provider-specific instructions](https://developers.openai.com/codex/guides/agents-md/)
  distinct from [Claude memory](https://code.claude.com/docs/en/memory) and
  [Gemini context](https://geminicli.com/docs/cli/gemini-md/). Report the readable checkout
  documents only. Their presence does not prove a provider applied them.
- For each reviewed domain, bind the exact prompt, dated finding, impact, source version and local
  artifacts as [provenance](https://www.w3.org/TR/prov-dm/). Ordinary research and file discovery
  convey no authority. Reviewers remain responsible for judging source quality and relevance.
- Require [timestamp offsets](https://www.rfc-editor.org/rfc/rfc3339) and real calendar dates.
  Serialize fixed fields in a stable order before [hashing](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
  This application-specific encoding makes no claim of full [JCS](https://www.rfc-editor.org/rfc/rfc8785) support.
- Resolve [real paths](https://nodejs.org/docs/latest-v24.x/api/fs.html) and check
  [checkout containment](https://nodejs.org/api/path.html) before hashing files.
  Validate [HTTPS URLs](https://nodejs.org/api/url.html) and [RepoMix scope](https://repomix.com/guide/usage).
- Include [Wrangler JSON](https://developers.cloudflare.com/workers/wrangler/configuration/)
  and [package dependency fields](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
  A malformed manifest cannot waive documentation checks.
- Enforce [conditionals](https://json-schema.org/understanding-json-schema/reference/conditionals)
  and [array constraints](https://json-schema.org/understanding-json-schema/reference/array) in the artifact.
  Recheck live files and references in code since static schema validation cannot establish provenance.
