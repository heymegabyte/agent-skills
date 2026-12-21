## Header compatibility

The release parser splits text into lines before parsing the YAML mapping. A raw Unicode separator can turn a quoted delimiter into a separate line. JSON stringification also leaves several control characters literal. Escape them only in metadata, so JSON and YAML readers decode the same underlying string. Replace isolated surrogates before serialization and discard blank triggers before selecting defaults.

Run `node --test tests/skill-description-discovery.test.mjs` with Python and PyYAML available. The regression reads a generated skill and its command through the repository parser. The test covers a separator-delimited marker, control characters, an isolated surrogate, noncharacters and a supplementary character.

### bin/forge-skill-from-openapi.mjs

- Lines 377–412. Keep the Twilio authentication example specific to its intended API. [www.twilio.com](https://www.twilio.com/docs/usage/requests-to-twilio).
- Lines 413–419. Encode characters that cannot safely appear literally in a YAML header. [yaml.org](https://yaml.org/spec/1.2.2/#51-character-set).
- Lines 420–459. Use the operation summary or its fallback to describe the generated command. [spec.openapis.org](https://spec.openapis.org/oas/v3.1.1.html).
- Lines 460–464. Protect the description and argument hint from line splitting. [docs.python.org](https://docs.python.org/3/library/stdtypes.html#str.splitlines).
- Lines 465–647. Keep command examples and request parameters outside the header. [spec.openapis.org](https://spec.openapis.org/oas/v3.1.1.html).
- Lines 648–677. Preserve the existing client credential configuration. [www.twilio.com](https://www.twilio.com/docs/usage/requests-to-twilio).
- Lines 678–684. Bound title and description excerpts by Unicode code point. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/Symbol.iterator).
- Lines 685–688. Normalize isolated surrogates before deduplicating triggers. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/toWellFormed).
- Lines 689–698. Write title, version and activation metadata with the same serializer. [yaml.org](https://yaml.org/spec/1.2.2/#51-character-set).
- Lines 699–740. Separate usage examples from activation metadata and describe overwrite behavior. [agentskills.io](https://agentskills.io/specification).

### tests/skill-description-discovery.test.mjs

- Lines 1–13. Run the generator with a bounded child process. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 14–23. Preserve the difference between coordination and an assigned verdict. [agentskills.io](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 24–37. Use disposable fixtures and check generated scalar values. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 38–47. Preserve supplementary characters and punctuation. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/Symbol.iterator).
- Lines 48–54. Keep context available for long titles. [agentskills.io](https://agentskills.io/specification).
- Lines 55–61. Check the documented replacement and authentication examples. [spec.openapis.org](https://spec.openapis.org/oas/v3.1.1.html).
- Lines 62–79. Use the actual parser on both file formats to check delimiter handling. [docs.python.org](https://docs.python.org/3/library/stdtypes.html#str.splitlines).
- Lines 80–90. Compare decoded metadata with the well-formed input. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/toWellFormed).

## Discovery review

The source ranges in the earlier report refer to `8eb69714`. Its prompt sample describes a before and after comparison on that revision. The authored descriptions and generated copies have separate checks. No native client selection rate is inferred from a lexical ranking.

### openspec/changes/clarify-skill-discovery/design.md

- Lines 1–9. Distinguish the local opening convention from the portable description limit. [agentskills.io](https://agentskills.io/specification).
- Lines 10–16. Treat the 25 prompt comparison as a sample with a shared routing name. [agentskills.io](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 17–24. Keep inventory and worker diagnostics distinct. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 25–32. Preserve the assignment boundary between coordination and verdict skills. [agentskills.io](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 33–52. Keep activation text focused on the provider task and leave prerequisites in the body. [agentskills.io](https://agentskills.io/specification).
- Lines 53–68. Distinguish CLI, registry, media production and migration requests. [agentskills.io](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 69–84. Retain provider and analytics cues without implying live authorization. [agentskills.io](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 85–100. Differentiate payment, delivery and test workflows by the requested outcome. [agentskills.io](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 101–112. Keep migration, voice and messaging triggers distinct. [agentskills.io](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 113–120. Two routing copies share the same name. [agentskills.io](https://agentskills.io/specification).
- Lines 121–152. Check both generated formats against the source descriptions. [agentskills.io](https://agentskills.io/specification).
- Lines 153–164. Use the updated serializer when reproducing the historical generator checks. [yaml.org](https://yaml.org/spec/1.2.2/#51-character-set).
- Lines 165–173. Template examples document the output contract independently of generated source. [spec.openapis.org](https://spec.openapis.org/oas/v3.1.1.html).
- Lines 174–181. The original JSON assertions now have complementary YAML coverage. [docs.python.org](https://docs.python.org/3/library/stdtypes.html#str.splitlines).
