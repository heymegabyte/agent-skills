## Decision

Treat task 9.4 as an offline record of a particular observation. Respect the recorded counts. Match IDs independently of ordering, count authenticated rows and restrict each signal to the appropriate vocabulary. Keep the historical artifact unchanged.

## Research by section

### schemas/harness-capability-matrix.schema.json

- Lines 1–27. Bind task identity and timestamp to the recorded schema version. [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation) [JSON](https://www.rfc-editor.org/rfc/rfc8259.html)
- Lines 28–71. Keep installation metadata separate from probe limitations. Require nonblank source information and an offline policy. [OWASP logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation) [String constraints](https://json-schema.org/understanding-json-schema/reference/string)
- Lines 72–150. One slot per required role and exactly two available authentication observations. Cross-check with the recorded tally. [Array validation](https://json-schema.org/understanding-json-schema/reference/array) [Core applicators](https://json-schema.org/draft/2020-12/json-schema-core)
- Lines 151–194. Constrain the fixed historical totals and reject blank claim limits. [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation) [String constraints](https://json-schema.org/understanding-json-schema/reference/string)
- Lines 195–220. Restrict evidence to nonblank text and enumerated statuses. [String constraints](https://json-schema.org/understanding-json-schema/reference/string) [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation)
- Lines 221–272. Limit each role signal. Forbid live success in a receipt that requested no model turns. [Core applicators](https://json-schema.org/draft/2020-12/json-schema-core) [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation) [Paperclip](https://paperclip.ing/docs) [OpenClaw profiles](https://docs.openclaw.ai/concepts/agent-workspace)
- Lines 273–308. Require installation and wrapper evidence and keep blockers visible. [Array validation](https://json-schema.org/understanding-json-schema/reference/array) [Validation vocabulary](https://json-schema.org/draft/2020-12/json-schema-validation)
- Lines 309–354. Only the Claude fixture recorded a successful native hook. This is an observation about this installation. [Claude hooks](https://code.claude.com/docs/en/hooks) [Conditional schemas](https://json-schema.org/understanding-json-schema/reference/conditionals)
- Lines 355–390. Align authentication evidence with each row and preserve interpretation as an offline snapshot. [Conditional schemas](https://json-schema.org/understanding-json-schema/reference/conditionals) [Array validation](https://json-schema.org/understanding-json-schema/reference/array)

### tests/harness-capability-matrix.test.ts

- Lines 1–29. Use the historical workflow locator and typed mutation inputs. [Node tests](https://nodejs.org/api/test.html) [Filesystem](https://nodejs.org/api/fs.html)
- Lines 30–40. Keep wrapper output separate from provider execution. [Claude hooks](https://code.claude.com/docs/en/hooks) [Node tests](https://nodejs.org/api/test.html)
- Lines 41–80. Challenge counts, status compatibility, strength membership and role coverage with independent mutations. Accept valid reordering at schema level. [Node tests](https://nodejs.org/api/test.html) [Array validation](https://json-schema.org/understanding-json-schema/reference/array) [Independent validation](https://python-jsonschema.readthedocs.io/en/stable/validate/)

## Evidence boundary

The independent Draft 2020-12 verifier accepted both orders and rejected 192 invalid cases. Structural validation cannot establish the authenticity of the historical narrative or current provider availability.
