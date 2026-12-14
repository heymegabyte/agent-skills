# Local control plans

Preserve a standalone, dependency-free CLI. Explicit site metadata outranks inference. Equal matches require clarification. The local risk rules follow the control-plane architecture. Cache instructions are advisory and require a deployment mapping.

The TOML reader supports common root keys and simple route tables. It is a discovery aid with no full TOML validation. The hashed-name convention covers dot-separated hexadecimal names. Unknown build mappings need inspection.

## Section research

### control-plane/ccctl.mjs

- Lines 1–16. Preserve one command result on stdout so piped consumers can parse a complete document. [proc](https://nodejs.org/docs/latest-v24.x/api/process.html), [json](https://www.rfc-editor.org/rfc/rfc8259.html).
- Lines 17–25. Locate the optional registry alongside this vendored module even when the working directory differs. [esm](https://nodejs.org/api/esm.html), [url](https://nodejs.org/api/url.html).
- Lines 26–41. Request headers describe the existing verification client. No availability guarantee or live test follows from them. [http](https://www.rfc-editor.org/rfc/rfc9110.html), [fetch](https://nodejs.org/api/globals.html).
- Lines 42–46. Compare ASCII hosts case-insensitively and keep explicit repository paths distinct. [path](https://nodejs.org/api/path.html), [dns](https://www.rfc-editor.org/rfc/rfc4343.html).
- Lines 47–60. Account for escapes and quoted comment delimiters. Separate adjacent tokens across block comments. [jsonc](https://jsonc.org/), [json](https://www.rfc-editor.org/rfc/rfc8259.html).
- Lines 61–78. Permit the registry’s trailing commas and reject unterminated comments. [jsonc](https://jsonc.org/), [json](https://www.rfc-editor.org/rfc/rfc8259.html).
- Lines 79–88. Report malformed local configuration by path without echoing file contents. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [json](https://www.rfc-editor.org/rfc/rfc8259.html).
- Lines 89–100. Preserve standalone operation with an absent registry. Match declared aliases using normalized names. [jsonc](https://jsonc.org/), [dns](https://www.rfc-editor.org/rfc/rfc4343.html).
- Lines 101–112. Refuse ambiguous registry matches before considering the default root directories. [path](https://nodejs.org/api/path.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 113–121. Restrict basic TOML inference to simple assignments outside named environments. Reject multiline strings. [toml](https://toml.io/en/v1.0.0), [wrangler](https://developers.cloudflare.com/workers/wrangler/configuration/).
- Lines 122–132. Handle string and inline-table routes plus top-level route tables. Ignore unrelated settings. [toml](https://toml.io/en/v1.0.0), [routes](https://developers.cloudflare.com/workers/configuration/routing/routes/).
- Lines 133–143. Read JSON and JSONC as well as TOML. Extract concrete hosts from route patterns and exclude wildcard hosts. [wrangler](https://developers.cloudflare.com/workers/wrangler/configuration/), [routes](https://developers.cloudflare.com/workers/configuration/routing/routes/).
- Lines 144–152. Prefer a declared package manager to leftover lockfiles when the declaration is recognized. [pkg](https://nodejs.org/api/packages.html), [pnpm](https://pnpm.io/cli/run).
- Lines 153–163. Keep framework detection independent of the Wrangler configuration extension. [vite](https://vite.dev/guide/assets.html), [wrangler](https://developers.cloudflare.com/workers/wrangler/configuration/).
- Lines 164–177. Select explicit script invocation after resolving the manager. A pnpm deploy command has distinct semantics from a deploy script. [scripts](https://docs.npmjs.com/cli/v11/using-npm/scripts), [pnpm](https://pnpm.io/cli/run).
- Lines 178–188. Check that a repository path exists and stop walking at the filesystem root. [path](https://nodejs.org/api/path.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 189–206. Consider all immediate project directories. Prefer a manifest over inferred routes and fail on ties. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 207–216. Read package facts, site metadata and root Worker configuration as separate inputs. [pkg](https://nodejs.org/api/packages.html), [wrangler](https://developers.cloudflare.com/workers/wrangler/configuration/).
- Lines 217–223. Pending DNS requires a known live URL. A guessed account name can direct verification to another host. [dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/), [dns](https://www.rfc-editor.org/rfc/rfc4343.html).
- Lines 224–235. Refuse conflicting manifest and registry identities. Keep command inference consistent with overrides. [dns](https://www.rfc-editor.org/rfc/rfc4343.html), [scripts](https://docs.npmjs.com/cli/v11/using-npm/scripts).
- Lines 236–243. Require evidence for the account subdomain. Preserve a real www hostname and strip route syntax. [dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/), [routes](https://developers.cloudflare.com/workers/configuration/routing/routes/).
- Lines 244–267. Emit source labels and explicit overrides before falling back to inferred commands and URLs. [wrangler](https://developers.cloudflare.com/workers/wrangler/configuration/), [scripts](https://docs.npmjs.com/cli/v11/using-npm/scripts).
- Lines 268–286. Match domain queries exactly. Retain path-based lookup and report unresolved targets. [path](https://nodejs.org/api/path.html), [dns](https://www.rfc-editor.org/rfc/rfc4343.html).
- Lines 287–293. Recognize plurals, donation language and Worker config variants. Component paths alone do not prove a cosmetic change. [regex](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Word_boundary_assertion), [risk](https://istqb.org/certifications/certified-tester-foundation-level).
- Lines 294–318. Check sensitive paths first and avoid an empty array satisfying the asset-only branch. [threshold](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/every), [regex](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Word_boundary_assertion).
- Lines 319–350. Retain the project’s three verification plans and existing rollback expectations. These thresholds are local policy. [risk](https://istqb.org/certifications/certified-tester-foundation-level), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 351–362. Keep hashed build assets out of the exact URL list. Confirm the published names before relying on caching. [vite](https://vite.dev/guide/assets.html), [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 363–372. Retain actual service worker paths. Encode each public path segment and account for unmapped outputs independently. [sw](https://web.dev/articles/service-worker-lifecycle), [encode](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent), [vite](https://vite.dev/guide/assets.html).
- Lines 373–387. Require an explicit file list before recommending no action. Match the real cache key and served HTML routes. [purge](https://developers.cloudflare.com/cache/how-to/purge-cache/purge-by-single-file/), [vite](https://vite.dev/guide/assets.html).
- Lines 388–403. Review status, header observations and optional body checks as separate signals. Header presence remains informational. [http](https://www.rfc-editor.org/rfc/rfc9110.html), [fetch](https://nodejs.org/api/globals.html).
- Lines 404–420. Review relative asset lookup and status reporting statically. This change makes no external request. [url](https://nodejs.org/api/url.html), [http](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 421–439. Interpret the doctor output as local availability flags only. No provider state was queried. [proc](https://nodejs.org/docs/latest-v24.x/api/process.html), [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 440–450. Accept repeated file options, normalize separators and reject empty or ambiguous path components. [args](https://nodejs.org/api/util.html), [path](https://nodejs.org/api/path.html).
- Lines 451–460. Preserve a parseable failure document and a distinct usage exit code. [proc](https://nodejs.org/docs/latest-v24.x/api/process.html), [json](https://www.rfc-editor.org/rfc/rfc8259.html).
- Lines 461–477. Pass all positional words to the classifier and signal lookup failure to shell callers. [args](https://nodejs.org/api/util.html), [proc](https://nodejs.org/docs/latest-v24.x/api/process.html).
- Lines 478–491. Distinguish an explicit target from an unquoted multiword intent and share the same risk and cache functions. [path](https://nodejs.org/api/path.html), [risk](https://istqb.org/certifications/certified-tester-foundation-level).
- Lines 492–503. Preserve the existing separation between verification and local planning. Reject invalid status options before dispatch. [fetch](https://nodejs.org/api/globals.html), [http](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 504–521. Return machine-readable usage and operational errors. Allow stdout to drain on failure. [proc](https://nodejs.org/docs/latest-v24.x/api/process.html), [json](https://www.rfc-editor.org/rfc/rfc8259.html).

### tests/control-plan.test.mjs

- Lines 1–14. Copy only the executable into a fresh fixture and register cleanup with the test runner. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 15–30. Spawn a bounded child with only fixture roots and verify both the exit code and parsed envelope. [child](https://nodejs.org/api/child_process.html), [proc](https://nodejs.org/docs/latest-v24.x/api/process.html).
- Lines 31–45. Check nested environments, wildcard exclusion and explicit host preservation. [jsonc](https://jsonc.org/), [routes](https://developers.cloudflare.com/workers/configuration/routing/routes/).
- Lines 46–66. Exercise route lists, literal strings, misleading comments and nested preview tables. [toml](https://toml.io/en/v1.0.0), [wrangler](https://developers.cloudflare.com/workers/wrangler/configuration/).
- Lines 67–77. Check canonical aliases and package commands after local overrides. [pnpm](https://pnpm.io/cli/run), [dns](https://www.rfc-editor.org/rfc/rfc4343.html).
- Lines 78–87. Require failures for ambiguous projects, missing paths and absent markers. [fs](https://nodejs.org/docs/latest-v24.x/api/fs.html), [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 88–97. Prove that repeated options retain high-risk evidence and a component change still gets behavioral tests. [args](https://nodejs.org/api/util.html), [risk](https://istqb.org/certifications/certified-tester-foundation-level).
- Lines 98–106. Keep an unquoted multiword intent intact while inferring a project manager. [pkg](https://nodejs.org/api/packages.html), [args](https://nodejs.org/api/util.html).
- Lines 107–118. Check mutually exclusive hashed and mutable plans, encoded URLs and real worker file names. [vite](https://vite.dev/guide/assets.html), [purge](https://developers.cloudflare.com/cache/how-to/purge-cache/purge-by-single-file/), [sw](https://web.dev/articles/service-worker-lifecycle).
- Lines 119–125. Check malformed options and unknown commands without starting a remote operation. [args](https://nodejs.org/api/util.html), [proc](https://nodejs.org/docs/latest-v24.x/api/process.html).
- Lines 126–136. Use synthetic account data to distinguish a known live URL from a missing one. [dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/), [toml](https://toml.io/en/v1.0.0).
- Lines 137–144. Reverse the input order to expose accidental dependence on prior route detection. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set), [vite](https://vite.dev/guide/assets.html).
- Lines 145–151. Reject a mismatch between registry and project identity. [dns](https://www.rfc-editor.org/rfc/rfc4343.html), [jsonc](https://jsonc.org/).
- Lines 152–158. Preserve an existing relative project path and join the remaining intent words. [path](https://nodejs.org/api/path.html), [scripts](https://docs.npmjs.com/cli/v11/using-npm/scripts).
