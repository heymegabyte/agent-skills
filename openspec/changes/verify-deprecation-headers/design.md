# HTTP lifecycle dates

## Decision

Emit an RFC 9745 structured date and a separate RFC 8594 Sunset value. The public options retain the true shorthand, which now means the current second. A caller announcing a fixed policy should pass the policy date explicitly.

Keep support for the two historical wire forms when reading. The date helper handles a single bare structured date and canonical legacy GMT timestamps. It does not implement a general structured field parser. The response adapter validates all supplied inputs before the first header call.

## Section research

### template/utils/deprecation-headers.ts

- Lines 1–6. Keep announcement and removal as separate HTTP signals. [RFC 9745](https://www.rfc-editor.org/rfc/rfc9745.html).
- Lines 7–21. Assign public error fields explicitly for native Node strip-only execution. [TypeScript runtime](https://nodejs.org/api/typescript.html).
- Lines 22–32. Accept a known date or a convenience call for the current second. Document the migration guide relation. [Lifecycle fields](https://www.rfc-editor.org/rfc/rfc9745.html).
- Lines 33–37. Use the optional append argument supported by Hono. [Hono context source](https://raw.githubusercontent.com/honojs/hono/main/src/context.ts).
- Lines 38–45. Require a date or zoned ISO timestamp. Round trip the calendar day to reject silent date normalization. [Date parsing](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
- Lines 46–53. Bound the HTTP year and convert to whole seconds, including instants before the Unix epoch. [Structured dates](https://www.rfc-editor.org/rfc/rfc9651.html).
- Lines 54–57. Reject raw delimiters and malformed percent encoding before interpolation. [URI syntax](https://www.rfc-editor.org/rfc/rfc3986.html).
- Lines 58–62. Validate relative references against a disposable base and preserve their original target. [Web Linking](https://www.rfc-editor.org/rfc/rfc8288.html).
- Lines 63–70. Prepare all dates before setting headers. Use a fixed input for a stable lifecycle policy. [Deprecation](https://www.rfc-editor.org/rfc/rfc9745.html).
- Lines 71–74. Reject a removal timestamp earlier than the announcement. [Sunset ordering](https://www.rfc-editor.org/rfc/rfc9745.html).
- Lines 75–75. Prefix the signed integer timestamp with the structured date marker. [Structured field syntax](https://www.rfc-editor.org/rfc/rfc9651.html).
- Lines 76–76. Serialize Sunset as an IMF-fixdate in GMT. [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 77–79. Append the migration guide alongside other response links. [Append semantics](https://developer.mozilla.org/en-US/docs/Web/API/Headers/append).
- Lines 80–87. Keep the null result when a date is unavailable or a legacy true value is present. [Fetch Headers](https://developer.mozilla.org/en-US/docs/Web/API/Headers/get).
- Lines 88–90. Limit the structured integer to fifteen digits and validate the JavaScript date range. [Structured integer grammar](https://www.rfc-editor.org/rfc/rfc9651.html).
- Lines 91–97. Accept canonical legacy GMT timestamps by requiring exact serialization after parsing. [UTC serialization](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toUTCString).
- Lines 98–104. Preserve the presence predicate for a scheduled announcement as well as a past one. [Deprecation semantics](https://www.rfc-editor.org/rfc/rfc9745.html).

### tests/deprecation-headers.test.ts

- Lines 1–9. Run the public template exports directly in native tests. [Node test runner](https://nodejs.org/api/test.html).
- Lines 10–20. Model Hono append semantics over real Fetch headers with a preexisting relation. [Hono implementation](https://raw.githubusercontent.com/honojs/hono/main/src/context.ts).
- Lines 21–34. Round trip the RFC example with an explicit offset, fractional input and an unrelated link. [RFC example](https://www.rfc-editor.org/rfc/rfc9745.html).
- Lines 35–46. Bound both convenience forms by measurements taken during the call. [Strict assertions](https://nodejs.org/api/assert.html).
- Lines 47–56. Check negative seconds, zero and equality at the removal boundary. [Structured field dates](https://www.rfc-editor.org/rfc/rfc9651.html).
- Lines 57–67. Distinguish the missing signal from historic responses without losing the public predicate. [Headers lookup](https://developer.mozilla.org/en-US/docs/Web/API/Headers/get).
- Lines 68–75. Reject malformed dates, overlong integers and multiple items. Check diagnostic metadata. [Integer and item grammar](https://www.rfc-editor.org/rfc/rfc9651.html).
- Lines 76–87. Reject invalid calendar values and reversed lifecycle dates before mutating any response fields. [Date ordering](https://www.rfc-editor.org/rfc/rfc9745.html).
- Lines 88–94. Constrain the migration URI to a single well-formed link target. [Link serialization](https://www.rfc-editor.org/rfc/rfc8288.html).

### package.json

- Lines 101–117. Review numbered lifecycle patterns. The retired 03 category contributes no files. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 118–125. Identify the eight delivery categories included by directory. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 126–134. Include policy, loop templates, pack metadata and kernel resources. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 135–148. Identify platform references, hooks and control-plane resources. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 149–162. Trace evaluation, instruction and routing configuration files. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 163–177. Check agent profiles, forge templates and explicitly named skill directories. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 178–185. The plural templates glob does not cover singular template utilities. List the lifecycle helper explicitly. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 186–190. Include utility conventions, fixtures, schemas and executable support trees. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 191–199. Include operator instructions, routing indexes and profiles. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 200–214. Review named editor files and hidden platform directories. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 215–220. Include OpenClaw and MCP material plus plugin manifests. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 221–235. Check remaining client-specific distribution paths and instructions. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 236–240. Include JSR wrappers, project metadata and license material. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 241–247. Close the allowlist with six referenced operating guides. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).

### bin/check-package-closure.mjs

- Lines 91–99. Require named policy and integration guides. [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 100–110. Include governance rules and delivery trace documentation. [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 111–123. Retain evaluation fixtures, commands and health validators. [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 124–136. Check build guidance alongside PWA and icon validators. [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 137–148. Check storage, recovery, browser workflow and performance guides. [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 149–160. Retain release, monitoring and user experience material. [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 161–170. Include architecture guides and site validation modules. [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 171–175. Pair generated indexes with their metadata and routing tools. [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 176–177. Require both date helpers alongside hook and harness checks. [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 178–185. Check provider metadata, generated instructions and policy support files. [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 186–192. Expand lint-stack names under the template prefix, including hidden files. [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 193–200. Include QA fixtures, template utilities and report validators. [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 201–202. Require every listed archive member. All 175 validation entries appeared in the dry run. [npm](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 226–231. Create an archive without package scripts and capture its JSON listing. [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 236–248. Check the final paths and compare unpacked source bytes with the checkout. [npm archive](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
