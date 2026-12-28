# Semgrep template verification

Run `python3 -B tests/semgrep-templates.test.py` with Python 3, PyYAML and Semgrep. The test uses local rules and synthetic inputs. It disables metrics and version checks. The deployed pre-push command additionally requests automatic selection and uses the findings exit code. The installer runs with --config-only in a temporary directory. No registry scan or persistent consumer changes were performed.

## Findings and limits

- Semgrep 1.165.0 rejected each original configuration with InvalidRuleSchemaError for a missing languages field. Both sets now load under strict scanning.
- The standalone suite checks twelve rules. The installed layout checks eight baseline and three custom rules. Both compare exact findings including multiplicity, path and line and require every target in the scanned list.
- Hono checks exercise inline asynchronous JSON reads with and without middleware. Separate named handlers, custom parsers and computed status codes require review. The health check recognizes route declarations only.
- The type pattern skips comments and quoted strings before matching explicit annotations and assertions. Template interpolations, unusual syntax and type inference require a TypeScript-aware check.
- Token-shaped strings may be examples. Review the location privately. Publishable Stripe keys do not imply a credential disclosure. Keep dedicated secret scanning enabled.
- The Bash probe expanded a defined variable beside the multiplication glyph under nounset. Keep braces for readability. A backup suffix makes the tested sed invocation explicit on GNU and BSD. Remove backups only after reviewing the result.

## Section review

### templates/semgrep-rules/emdash-base.yaml

- Lines 1–10. Scope the fetch review to application source and recommend typed internal calls. [hono.dev](https://hono.dev/docs/guides/rpc).
- Lines 11–19. Match D1 statement preparation for alternative context variable names and exempt the repository directories. [developers.cloudflare.com](https://developers.cloudflare.com/d1/worker-api/d1-database/).
- Lines 20–28. Separate secret key prefixes from publishable keys and require a plausible literal. [docs.stripe.com](https://docs.stripe.com/keys).
- Lines 29–41. Check the actual body read rather than the mere presence of a route. [hono.dev](https://hono.dev/docs/guides/validation).
- Lines 42–50. Skip comments and string examples when looking for explicit any. [www.pcre.org](https://www.pcre.org/current/doc/html/pcre2pattern.html).
- Lines 51–58. Use structured application logging and avoid exporting arbitrary values. [developers.cloudflare.com](https://developers.cloudflare.com/workers/observability/logs/workers-logs/).
- Lines 59–65. Match comment directives and leave example strings alone. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-2-6.html).
- Lines 66–73. Limit unfinished-work markers to comment positions. [semgrep.dev](https://semgrep.dev/docs/writing-rules/rule-syntax).
- Lines 74–81. Distinguish draft copy from the legitimate placeholder attribute. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/placeholder).
- Lines 82–89. Match empty catch bodies with and without the optional binding. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/try...catch).
- Lines 90–102. Restrict error envelope warnings to literal client and server error status codes. [hono.dev](https://hono.dev/docs/api/context).
- Lines 103–110. Identify three explicit health route registrations without inferring runtime availability. [hono.dev](https://hono.dev/docs/api/routing).

### templates/lint-stack/.semgrep/baseline.yml

- Lines 1–4. Separate automatic rules from the local baseline. [semgrep.dev](https://semgrep.dev/docs/running-rules).
- Lines 5–15. Remove exception pass-through from logging advice. [developers.cloudflare.com](https://developers.cloudflare.com/workers/runtime-apis/context/).
- Lines 16–24. Check explicit any while allowing unknown and excluding declaration files. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html).
- Lines 25–30. Recognize suppression directives in comments. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-9.html).
- Lines 31–37. Match quoted token assignments in source or configuration and allow variable references. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 38–45. Specify generic scanning for the token-shaped text pattern. [semgrep.dev](https://semgrep.dev/docs/writing-rules/rule-syntax).
- Lines 46–53. Recognize the bare in-place option with quoted expressions. [www.gnu.org](https://www.gnu.org/software/sed/manual/sed.pdf#page=5).
- Lines 46–53. Use an explicit backup suffix across BSD and GNU variants. [man.freebsd.org](https://man.freebsd.org/cgi/man.cgi?query=sed&sektion=1).
- Lines 54–65. First-value conversions can remain pending without an emission or completion. [rxjs.dev](https://rxjs.dev/api/index/function/firstValueFrom).
- Lines 54–65. Last-value conversion requires completion. [rxjs.dev](https://rxjs.dev/api/index/function/lastValueFrom).
- Lines 66–78. Apply validation guidance to actual JSON reads on write routes. [hono.dev](https://hono.dev/docs/guides/validation).

### templates/lint-stack/semgrep-custom/bash-set-u-unicode-var.yml

- Lines 1–13. Recommend braced expansion beside glyphs without asserting an inevitable nounset error. [www.gnu.org](https://www.gnu.org/software/bash/manual/bash.pdf#page=33).

### templates/lint-stack/semgrep-custom/bash-printf-leading-dash.yml

- Lines 1–19. Test a leading dash format and the explicit end of options marker. [www.gnu.org](https://www.gnu.org/software/bash/manual/bash.pdf).

### templates/lint-stack/semgrep-custom/no-gitlab-megabytelabs-deps.yml

- Lines 1–26. Exercise scoped dependency keys and an unrelated public dependency. A scope alone cannot establish the registry host. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/scope).

### rules/lint-doctrine.md

- Lines 63–63. Correct the description of the remote selection and custom baseline. [semgrep.dev](https://semgrep.dev/docs/running-rules).
- Lines 100–102. Keep the brace convention distinct from observed shell errors. [www.gnu.org](https://www.gnu.org/software/bash/manual/bash.pdf#page=33).

### templates/lint-stack/README.md

- Lines 35–42. Document engine requirements, local scan options, remote selection and the separate informational rule. [semgrep.dev](https://semgrep.dev/docs/cli-reference).

### tests/semgrep-templates.test.py

- Lines 1–19. Isolate the examples from user projects. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 20–37. Pair each standalone rule with a negative control. [semgrep.dev](https://semgrep.dev/docs/writing-rules/testing-rules).
- Lines 38–68. Provide paired controls for every installed rule including the custom files. [semgrep.dev](https://semgrep.dev/docs/writing-rules/testing-rules).
- Lines 69–83. Parse each rule inventory before deciding whether the engine is available. [pyyaml.org](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 84–106. Build both configuration layouts and derive expected finding positions. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 107–123. Check middleware, validated bodies, directives and TypeScript strings. [hono.dev](https://hono.dev/docs/guides/validation).
- Lines 124–131. Cover configuration literals and environment substitution. [developers.cloudflare.com](https://developers.cloudflare.com/workers/configuration/secrets/).
- Lines 132–158. Exercise alternative catch, health and database syntax and path exclusions. [semgrep.dev](https://semgrep.dev/docs/writing-rules/pattern-syntax).
- Lines 159–178. Require strict local JSON output with bounded runtime and disabled metrics. [semgrep.dev](https://semgrep.dev/docs/cli-reference).
- Lines 179–193. Check engine errors, scanned files and exact finding counts independently. [docs.python.org](https://docs.python.org/3/library/unittest.html).
