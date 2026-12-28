# Validate what the package consumes

## Decision

Claude accepts multiple component forms. This repository packages dedicated skill directories and Markdown files. Keep one canonical spelling per path so uniqueness is meaningful. Keep the manifest self-contained and separate from marketplace-only fields.

The dependency-free validator supports object properties, local references, patterns and unique arrays. Use these for the common checks and independently validate the Draft 2020-12 schema. Native plugin discovery is outside the offline checks.

## Section research

### .claude-plugin/plugin.schema.json

- Lines 1–5. Retain the schema identifier and distinguish this release profile from the complete client format. [ref](https://json-schema.org/understanding-json-schema/structuring).
- Lines 6–9. Require the two component arrays consumed by bin/check-package-closure.mjs and reject unrecognized keys. [obj](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 10–15. Use a lowercase namespace, with the repository's length limit and single separator convention. [plugin](https://code.claude.com/docs/en/plugins-reference).
- Lines 16–21. Bound the description and require a visible character. The standalone validator needs pattern checks for the upper limit. [str](https://json-schema.org/understanding-json-schema/reference/string).
- Lines 22–26. The release channel uses normal versions with three numeric fields and no padded numbers. [sem](https://semver.org/).
- Lines 27–35. Require an author object with a nonblank name. The former string branch allowed malformed authors. [plugin](https://code.claude.com/docs/en/plugins-reference).
- Lines 36–45. Optional contact fields use portable patterns alongside format annotations for validators with format support. [json](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 46–51. Share one web-link definition for the documentation and repository URLs. [ref](https://json-schema.org/understanding-json-schema/structuring).
- Lines 52–55. Preserve the local license label. Check its association with the license file in the test. [license](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 56–63. Reject duplicate discovery tags and whitespace-only entries. [arr](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 64–72. Require at least one distinct skill directory. The generator processes the directory list as an array. [skills](https://code.claude.com/docs/en/skills).
- Lines 73–81. Optional agent paths designate Markdown files. The shipped catalog uses directory discovery. [plugin](https://code.claude.com/docs/en/plugins-reference).
- Lines 82–90. Output styles are explicit Markdown files in this release. Require a nonempty list for the package inventory. [styles](https://code.claude.com/docs/en/output-styles).
- Lines 91–96. Require an HTTP or HTTPS prefix for web metadata. Format-aware validation supplements this basic check. [str](https://json-schema.org/understanding-json-schema/reference/string).
- Lines 97–100. The local profile uses explicit dedicated skill directories with slash-separated names. [plugin](https://code.claude.com/docs/en/plugins-reference).
- Lines 101–106. Share the relative Markdown path pattern for output styles and agent components. [plugin](https://code.claude.com/docs/en/plugins-reference).

### .claude-plugin/plugin.json

- Lines 1–4. The plugin name matches one marketplace entry and the version matches the package manifest. [market](https://code.claude.com/docs/en/plugin-marketplaces).
- Lines 5–8. The named author and web URL use the documented object form. [plugin](https://code.claude.com/docs/en/plugins-reference).
- Lines 9–11. The custom Rutgers label matches the LICENSE heading. The npm package references that file directly. License terms remain unchanged. [license](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 12–27. Keep the existing distinct search keywords and verify list uniqueness. [plugin](https://code.claude.com/docs/en/plugins-reference).
- Lines 28–35. Each early lifecycle directory resolves to its own SKILL.md. Gaps in numeric prefixes are intentional. [spec](https://agentskills.io/specification).
- Lines 36–43. Check the design, media, verification and generation skill paths against their actual entry files. [skills](https://code.claude.com/docs/en/skills).
- Lines 44–51. The eight delivery categories each have a dedicated skill entrypoint. [spec](https://agentskills.io/specification).
- Lines 52–56. Unnumbered operational skills share the same directory contract. [plugin](https://code.claude.com/docs/en/plugins-reference).
- Lines 57–58. Explicit style paths replace default scanning. Confirm the selected concise style exists. [styles](https://code.claude.com/docs/en/output-styles).

### tests/plugin-schema.test.mjs

- Lines 1–9. Resolve the schema and release metadata from the test module location. [url](https://nodejs.org/api/url.html).
- Lines 10–18. Check schema acceptance and compare package, marketplace and custom license metadata. [assert](https://nodejs.org/api/assert.html).
- Lines 19–24. Test each declared component's expected file directly. [fs](https://nodejs.org/api/fs.html).
- Lines 25–30. Alter name, contact, version, description and keyword fields independently. [test](https://nodejs.org/api/test.html).
- Lines 31–35. Exercise invalid component paths and reject marketplace-only strict and misplaced top-level monitors. [market](https://code.claude.com/docs/en/plugin-marketplaces).
- Lines 36–42. Require a diagnostic for the specific mutated field. [assert](https://nodejs.org/api/assert.html).
- Lines 43–48. Delete the output list in a copy and verify the required-property diagnostic. [obj](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 49–52. Keep zero-valued version fields, short identifiers and canonical nested paths valid. [sem](https://semver.org/).
