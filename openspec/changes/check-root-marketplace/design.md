# Marketplace release evidence

## Decision

- Check the repository's single-root release profile with the existing schema walker. The local profile is narrower than Claude Code's general marketplace format.
- Keep dynamic equality checks in tests. Require the published name and description to match the plugin, while allowing an independently named marketplace.
- Claude's native validator accepted both manifests. It warned that a plugin-root CLAUDE.md does not supply project context. The file supports repository contributors.
- Keep project instructions separate from installable skills. The [plugin guide](https://code.claude.com/docs/en/plugins) describes plugin components.
- No marketplace registration or live installation was performed. Roll back the schema and tests together if this package transitions to multiple plugins.

## Verification

- Three tests failed against the original schema. The focused suites passed 33 tests after correction, including installation of the loop template in a temporary directory.
- The constitution link resolves beside the installed README because the installer combines shared files and templates. Changing the source link would break the installed copy.
- Draft 2020-12 meta-validation and two passing and seven failing instances independently checked the local validator's decisions.

### .claude-plugin/marketplace.schema.json

- Lines 1–6. Declare the dialect and identify the local release profile. [json-schema.org](https://json-schema.org/draft/2020-12/json-schema-validation).
- Lines 7–9. Require marketplace identity, owner and entries and reject undeclared fields. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 10–12. Reuse a single name rule. [json-schema.org](https://json-schema.org/understanding-json-schema/structuring).
- Lines 13–28. Keep the named owner and optional contact address. [code.claude.com](https://code.claude.com/docs/en/plugin-marketplaces).
- Lines 29–38. Close the supported metadata shape and require meaningful text when supplied. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 39–42. Require an array containing a plugin. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 43–48. Require the root entry identity, location and local release description. [code.claude.com](https://code.claude.com/docs/en/plugin-marketplaces).
- Lines 49–51. Pin the source to the repository root. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/const).
- Lines 52–57. Reject entry typos and reuse the release description rule. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 58–60. Restrict this package to one entry. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 61–67. Match the local plugin naming grammar and length. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/string).
- Lines 68–75. Match the local description length and reject all whitespace. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/string).

### tests/plugin-schema.test.mjs

- Lines 1–10. Load repository fixtures for native Node tests. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 11–17. Check release version and license metadata. [code.claude.com](https://code.claude.com/docs/en/plugins-reference).
- Lines 18–22. Verify declared component files exist. [code.claude.com](https://code.claude.com/docs/en/plugins).
- Lines 23–40. Check each malformed field at its own error path. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 41–46. Verify the locally required output styles. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 47–51. Allow a short valid name and nested paths. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/string).
- Lines 52–56. Apply the separate marketplace schema to its own manifest. [json-schema.org](https://json-schema.org/understanding-json-schema/structuring).
- Lines 57–65. Check publication identity, content and source. [code.claude.com](https://code.claude.com/docs/en/plugin-marketplaces).
- Lines 66–73. Compare name grammar at boundaries. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/string).
- Lines 74–88. Exercise array cardinality and malformed nested metadata. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 89–96. Reject source substitutions and malformed entry data. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/const).
