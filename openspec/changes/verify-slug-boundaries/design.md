# Stable path segments

## Decision

Use hyphens while constructing the slug, then substitute the requested unreserved punctuation. This keeps trimming and length checks independent of custom characters. The validator describes the default route format. Collision resolution reserves space for each actual suffix before consulting the set.

Retain the ASCII policy and user-specified generation limits above 60. Existing stored identifiers remain unchanged. Resolving simultaneous writes still requires storage-level uniqueness.

## Section research

### template/utils/slug.ts

- Lines 1–9. Keep the utility independent of Node runtime imports so the same module runs on Workers. [Type stripping](https://nodejs.org/api/typescript.html).
- Lines 10–27. Preserve the distinct input error class and describe titles that lose every usable character. [Error subclasses](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error).
- Lines 28–40. Support the four unreserved punctuation characters for word breaks. The 60 character default is a local policy. [URI syntax](https://www.rfc-editor.org/rfc/rfc3986.html#section-2.3).
- Lines 41–57. The examples cover Latin folding. Compatibility decomposition alone does not transliterate every script. [Unicode normalization](https://unicode.org/reports/tr15/).
- Lines 58–63. Apply NFKD before discarding marks across all Unicode blocks. [Property escapes](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape).
- Lines 64–74. Preserve explicit mappings for characters that remain after decomposition and include upper-case sharp S. [Normalization](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize).
- Lines 75–85. Collapse punctuation into a single internal separator and trim at both string boundaries. [Boundary assertions](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Input_boundary_assertion).
- Lines 86–109. Default to lowercase hyphen-separated words and illustrate whole-word truncation. [Google URL guidelines](https://developers.google.com/search/docs/crawling-indexing/url-structure).
- Lines 110–114. A length must be positive and exactly representable before slicing. [Safe integers](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 115–118. Reject delimiters that would alter URL structure. [Reserved characters](https://www.rfc-editor.org/rfc/rfc3986.html#section-2.2).
- Lines 119–126. Fold case before applying the ASCII allowlist and reject a result without usable tokens. [Case folding](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/toLowerCase).
- Lines 127–132. Include the first excluded character in the boundary search so a complete final word survives. [Last index](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/lastIndexOf).
- Lines 133–137. Apply numeric policy after truncation and cap the prefixed result. [Slice](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/slice).
- Lines 138–140. Convert every remaining internal separator to the requested punctuation. [Replace all](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replaceAll).
- Lines 141–156. Keep the validator specific to the documented default route shape. [URL words](https://developers.google.com/search/docs/crawling-indexing/url-structure).
- Lines 157–160. Require a bounded sequence of nonempty tokens with anchored validation. [Regex testing](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/test).
- Lines 161–177. Retain deterministic numeric variants for callers providing an occupied set. [Sets](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 178–185. Convert arrays once and preserve any unclaimed input. [Membership](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set/has).
- Lines 186–193. Recompute the stem on every suffix width change and check the finished candidate. [String slices](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/slice).
- Lines 194–200. Retain the conditional Vitest suite for template consumers. [In-source testing](https://vitest.dev/guide/in-source.html).
- Lines 201–211. Keep accent and Scandinavian examples separate because decomposition and manual folding differ. [Unicode equivalence](https://unicode.org/reports/tr15/).
- Lines 212–220. Check the sharp S override alongside the unchanged ASCII path. [String replacement](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace).
- Lines 221–233. Verify default casing and boundaries around emoji and normalized words. [Readable URLs](https://developers.google.com/search/docs/crawling-indexing/url-structure).
- Lines 234–243. Retain limit and trailing-separator checks for long words and partial phrases. [Slices](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/slice).
- Lines 244–251. Verify explicit numeric opt-in separately from the prefixed default. [Test grouping](https://vitest.dev/guide/in-source.html).
- Lines 252–260. Distinguish empty input from invalid length configuration. [Errors](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Error).
- Lines 261–271. Cover alphanumeric success and case-sensitive rejection. [Regex checks](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/test).
- Lines 272–288. Reject incomplete and empty tokens at either boundary. [Assertions](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Input_boundary_assertion).
- Lines 289–297. Preserve unclaimed names and the first numbered candidate. [Membership](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set/has).
- Lines 298–307. Exercise repeated collisions and iterable inputs. [Set construction](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).

### tests/slug-boundaries.test.mjs

- Lines 1–10. Import the actual TypeScript source under the native runner. [Node TypeScript](https://nodejs.org/api/typescript.html).
- Lines 11–16. Compare exact, partial and first-word cuts. [Position semantics](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/lastIndexOf).
- Lines 17–25. Test all permitted unreserved separators including numeric and empty outcomes. [URI syntax](https://www.rfc-editor.org/rfc/rfc3986.html#section-2.3).
- Lines 26–34. Exercise malformed budgets and punctuation with typed exceptions. [Strict assertions](https://nodejs.org/api/assert.html).
- Lines 35–40. Check prefix width when truncation exposes a numeric token. [Slice bounds](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/slice).
- Lines 41–47. Compare equivalent spellings and marks outside the basic combining block. [Normalization forms](https://unicode.org/reports/tr15/).
- Lines 48–52. Require opposite validation outcomes on adjacent lengths. [Strict equality](https://nodejs.org/api/assert.html).
- Lines 53–61. Include occupied shortened candidates through the two-digit transition. [Set membership](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set/has).
- Lines 62–71. Check length, validity and repeated generation for 360 combinations in one deterministic test. [Node tests](https://nodejs.org/api/test.html).

### package.json

- Lines 101–125. Compare numbered skill globs against the [packed file list](https://docs.npmjs.com/cli/v11/commands/npm-pack/). Only the retired 03 category had no matches. It adds no files.
- Lines 126–141. Shared rules, manifests, prompts, hooks and reference patterns contribute archive members under the [npm inclusion rules](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 142–162. Verify control-plane documentation, evaluation cases and routing inputs in the [distribution](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 163–179. Confirm each named skill directory and the plural templates pattern have matches. The singular utility directory requires separate entries. [File selection](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 180–183. Retain explicit helper paths to avoid widening the [published file set](https://docs.npmjs.com/cli/v11/commands/npm-publish/).
- Lines 184–186. Include the standalone slug source alongside the date and deprecation utilities in the [npm package file list](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 187–200. The conventions, fixtures, scripts, schemas and generated indexes are separately included by [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 201–220. Check dot-prefixed client directories and plugin manifests against the actual [tarball](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 221–239. Verify remaining client and JSR patterns match at least one [package member](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 240–248. README and license have automatic inclusion rules. The named reference files rely on the [manifest](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).

### bin/check-package-closure.mjs

- Lines 91–110. Compare the packed policy, skill and conference files with local bytes. The whole validation array contains 176 matches. [Buffer equality](https://nodejs.org/api/buffer.html).
- Lines 111–123. Verify evaluation fixtures and validators ship together in the [package](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 124–136. Confirm UI, PWA and icon guidance and validator bytes match their [source files](https://nodejs.org/api/fs.html).
- Lines 137–155. Check deployment, quality, launch and monitoring documents through [binary comparison](https://nodejs.org/api/buffer.html).
- Lines 156–170. Compare onboarding documentation and sitemap, route, asset and citation scripts with [archive content](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 171–175. Pair catalog synchronization, crosslink and capability helpers with packaged indexes and policy. [File comparison](https://nodejs.org/api/buffer.html).
- Lines 176–177. Require the slug module in the package inventory. Its only Vitest references are conditional metadata, so copying the source requires no test dependency. [ES module metadata](https://nodejs.org/api/esm.html#importmeta).
- Lines 178–187. Check metadata helpers, instruction policy files, templates and installer sources in the [packed inventory](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 188–192. Expand the lint stack prefix for every listed file including hidden configuration files. [Archive rules](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#files).
- Lines 193–201. Confirm packaged QA, utility, output and data residency entries by [byte equality](https://nodejs.org/api/buffer.html).
- Lines 236–240. The existing exclusion check rejects missing entries in the [npm archive](https://docs.npmjs.com/cli/v11/commands/npm-pack/). Compare the extracted slug bytes and replay the eight tests in a temporary directory.
