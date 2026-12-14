# Package inventory integrity

## Decision

Use tracked platform members in a Git checkout and the on-disk inventory in a source export. Compare binary contents directly, including generated clients, before installing the package. Exercise the declared JSR export paths, catalog sources and actual Deno dry-run output separately.

## Section research

### bin/check-package-closure.mjs

- Lines 1–13. Bind subprocesses and helpers to the repository. [cli](https://nodejs.org/api/child_process.html).
- Lines 14–18. Include baseline validators and fixtures in the package. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 19–25. Resolve platform files, binaries and public exports. [pkg](https://nodejs.org/api/packages.html).
- Lines 26–33. Retain hydration commands and dependencies. [scripts](https://docs.npmjs.com/cli/v11/using-npm/scripts/).
- Lines 34–43. Require the loop assets referenced by installed commands. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 44–65. Resolve plugin metadata and Kimi paths from manifests. [codex](https://developers.openai.com/codex/plugins/).
- Lines 66–80. Cover output styles, agents and skill directories. [claude](https://code.claude.com/docs/en/plugins-reference).
- Lines 81–93. Keep canonical references alongside alias targets. [skill](https://agentskills.io/specification).
- Lines 94–97. Include discovery indexes. [llms](https://llmstxt.org/).
- Lines 98–115. Keep policy files available to installed validators. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 116–130. Check evaluation and CLI validator dependencies. [cli](https://nodejs.org/api/child_process.html).
- Lines 131–144. Verify packaged app and PWA assets. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 145–160. Require operating and assurance guides. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 161–177. Retain site QA resources. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 178–191. Include indexes and provider metadata. [pkg](https://nodejs.org/api/packages.html).
- Lines 192–209. Include schema, lint and utility dependencies. [schema](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 210–214. Establish the archive contract before packing. [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 215–218. Check package identity and code exports. [jsr](https://jsr.io/docs/package-configuration).
- Lines 219–232. Expand catalog entries and generated references. [skill](https://agentskills.io/specification).
- Lines 233–243. Disable lifecycle scripts and account for client files. [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 244–249. Compare extracted files with the source before installing. [tar](https://www.gnu.org/software/tar/manual/html_node/extract.html).
- Lines 250–260. Exercise installed loop commands in isolation. [install](https://docs.npmjs.com/cli/v11/commands/npm-install/).
- Lines 261–271. Run CLI and fleet checks and clean up temporary files. [fs](https://nodejs.org/api/fs.html).

### bin/lib/package-inventory.mjs

- Lines 1–6. Require regular files for byte comparison. [fs](https://nodejs.org/api/fs.html).
- Lines 7–14. Read tracked paths using NUL delimiters. [git](https://git-scm.com/docs/git-ls-files).
- Lines 15–22. Reject ambiguous platform path components. [path](https://nodejs.org/api/path.html).
- Lines 23–35. Expand tracked directories and support unpacked trees. [fs](https://nodejs.org/api/fs.html).
- Lines 36–44. Compare names, versions and public export keys. [pkg](https://nodejs.org/api/packages.html).
- Lines 45–60. Normalize paths and give explicit exclusions precedence. [path](https://nodejs.org/api/path.html).
- Lines 61–76. Report missing, excluded and byte-altered members separately. [bytes](https://nodejs.org/api/buffer.html).

### tests/package-inventory.test.mjs

- Lines 1–15. Set up repository and inventory helpers. [test](https://nodejs.org/api/test.html).
- Lines 16–32. Resolve public document URLs and check the catalog. [url](https://nodejs.org/api/url.html).
- Lines 33–48. Reject mismatched identity, exports and missing sources. [jsr](https://jsr.io/docs/package-configuration).
- Lines 49–58. Exercise an explicit exclusion under an included directory. [deno](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 59–73. Isolate temporary Git fixtures. [test](https://nodejs.org/api/test.html).
- Lines 74–98. Distinguish local notes from tracked files and deleted members. [git](https://git-scm.com/docs/git-ls-files).
- Lines 99–115. Detect equal-length binary changes as well as missing members. [bytes](https://nodejs.org/api/buffer.html).

### jsr.json

- Lines 1–4. Describe the full catalog without freezing a category count. [jsr](https://jsr.io/docs/package-configuration).
- Lines 5–10. Export three TypeScript entry points. [jsr](https://jsr.io/docs/package-configuration).
- Lines 11–24. Include early numbered categories and omit retired category 03. [deno](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 25–34. Restore the later numbered categories. [deno](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 35–43. Ship skill packs and loop resources. [deno](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 44–57. Include policy and hook dependencies. [deno](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 58–71. Include routing and command resources. [deno](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 72–87. Cover standalone service skills. [deno](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 88–100. Include utility scripts, examples and schemas. [deno](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 101–109. Retain discovery files. [deno](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 110–126. Include client variants. [deno](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 127–140. Retain plugin metadata. [deno](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 141–148. Ship TypeScript entry points. [deno](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 149–157. Retain supporting documentation. [deno](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 158–159. Close the publish configuration. [jsr](https://jsr.io/docs/package-configuration).

### package.json

- Lines 62–62. Run package inventory tests in catalog verification. [scripts](https://docs.npmjs.com/cli/v11/using-npm/scripts/).
- Lines 101–114. Include early numbered categories and omit retired category 03. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 115–124. Restore the later numbered categories. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 125–133. Ship skill packs and loop resources. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 134–147. Include policy and hook dependencies. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 148–161. Include routing and command resources. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 162–177. Cover standalone service skills. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 178–190. Include utility scripts, examples and schemas. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 191–199. Retain discovery files. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 200–216. Include client variants. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 217–230. Retain plugin metadata. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 231–238. Ship TypeScript entry points. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 239–247. Retain supporting documentation. [files](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).

### jsr/router.ts

- Lines 1–2. Resolve _router.md relative to import.meta.url and export its URL. [url](https://nodejs.org/api/url.html).

### jsr/profiles.ts

- Lines 1–2. Resolve SKILL_PROFILES.md relative to import.meta.url and export its URL. [url](https://nodejs.org/api/url.html).

### jsr/conventions.ts

- Lines 1–2. Resolve CONVENTIONS.md relative to import.meta.url and export its URL. [url](https://nodejs.org/api/url.html).
