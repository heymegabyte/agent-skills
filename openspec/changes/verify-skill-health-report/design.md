# Measure skill health from validated input

Parsing trigger lists with regular expressions split quoted phrases, missed folded YAML and gave duplicate phrases extra weight. Reuse the installed release validator in a single subprocess. The report measures catalog size and trigger diversity. It cannot establish model retrieval quality or exact tokenizer costs.

## Section research

### bin/skill-health-report.mjs

- Lines 1–18. The numbered catalog uses a local trigger extension. Keep its role separate from the standard skill description. [Agent Skills fields](https://agentskills.io/specification).
- Lines 19–25. Resolve the directory as a filesystem path to preserve spaces and encoded characters. [Node module directory](https://nodejs.org/api/esm.html#importmetadirname).
- Lines 26–38. Traverse regular Markdown files, count Unicode code points and round per file. [Directory entries](https://nodejs.org/docs/latest-v24.x/api/fs.html), [String iteration](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/Symbol.iterator), [Ceiling](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/ceil).
- Lines 39–47. Run one bounded parser with explicit path arguments. Require regular skill files and propagate validation failures. [Node child processes](https://nodejs.org/api/child_process.html).
- Lines 48–51. Trim, lowercase and canonicalize before deduplication. [Unicode normalization](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize), [Set semantics](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 52–63. Treat optional activation logs as unavailable without a home directory. [Node environment](https://nodejs.org/docs/latest-v24.x/api/process.html).
- Lines 64–81. Count matching records from JSON objects, arrays and individual valid JSON Lines. [JSON grammar](https://www.rfc-editor.org/rfc/rfc8259), [JSON Lines](https://jsonlines.org/).
- Lines 82–93. Scale to the observed range and retain the local midpoint convention for ties. [Min–max scaling](https://scikit-learn.org/stable/modules/generated/sklearn.preprocessing.MinMaxScaler.html).
- Lines 94–111. Sort directories before pairing them with trigger arrays and aggregate both activation aliases. [Node directory reads](https://nodejs.org/docs/latest-v24.x/api/fs.html), [Stable sorting](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort).
- Lines 112–130. Keep four decimal places and attach normalized cost and retrieval values before ranking. [Numeric formatting](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/toFixed).
- Lines 131–140. Preserve deterministic ties for the health ranking and five review slots. [Sort stability](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort).
- Lines 141–156. Emit only public report fields and let the process drain piped output. [Node process exit](https://nodejs.org/docs/latest-v24.x/api/process.html#processexitcode).
- Lines 157–186. Retain human-readable columns, advisory flags and ordered review queue. [String padding](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/padStart).

### bin/lib/skill_metadata.py

- Lines 1–13. Require the same YAML dependency for reports and releases. [PyYAML installation](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 14–28. Preserve the safe loader and reject duplicate keys before conversion to a dictionary. [Mapping keys](https://yaml.org/spec/1.2.2/), [Safe loaders](https://pyyaml.org/wiki/PyYAMLDocumentation).
- Lines 29–46. Validate the custom sequence fields as lists of nonempty text. [YAML sequences and scalars](https://yaml.org/spec/1.2.2/).
- Lines 47–66. Enforce standard name, description, compatibility and metadata constraints. [Agent Skills specification](https://agentskills.io/specification).
- Lines 67–78. Restrict local Markdown references to complete filename matches and keep duplicate detection. [Python fullmatch](https://docs.python.org/3/library/re.html).
- Lines 79–87. Preserve local numbered-directory and plugin naming rules. [Path parents](https://docs.python.org/3/library/pathlib.html), [Skill directory names](https://agentskills.io/specification).
- Lines 88–101. Match complete header delimiters while retaining body line endings. [Python splitlines](https://docs.python.org/3/library/stdtypes.html#str.splitlines).
- Lines 102–119. Emit ordered trigger arrays only on request. Keep the default catalog projection and reject partial output. [Python JSON encoding](https://docs.python.org/3/library/json.html).
- Lines 120–123. Reserve the explicit first argument for the new projection. [Python command arguments](https://docs.python.org/3/using/cmdline.html).

### tests/skill-health-report.test.mjs

- Lines 1–14. Locate the installed YAML package before isolating the home directory. [Python module search path](https://docs.python.org/3/using/cmdline.html#envvar-PYTHONPATH).
- Lines 15–43. Copy the actual parser and CLI into disposable fixtures and clean each after running. [Node test hooks](https://nodejs.org/docs/latest-v24.x/api/test.html), [Synchronous subprocesses](https://nodejs.org/api/child_process.html).
- Lines 44–58. Verify quoted commas, folded strings, Unicode estimates and unchanged default projection. [YAML scalar styles](https://yaml.org/spec/1.2.2/), [Strict equality checks](https://nodejs.org/api/assert.html).
- Lines 59–72. Mix arrays, pretty JSON, unrelated text and malformed records. [JSON Lines](https://jsonlines.org/), [JSON syntax](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 73–81. Verify rejection of non-string trigger items and absence of partial JSON. [YAML types](https://yaml.org/spec/1.2.2/).
- Lines 82–95. Check complete piped output, tied scores and human-readable flags for 99 synthetic skills. [Process output](https://nodejs.org/docs/latest-v24.x/api/process.html).
- Lines 96–106. Confirm opposite ranking extremes and correct review attribution after sorting. [Range scaling](https://scikit-learn.org/stable/modules/generated/sklearn.preprocessing.MinMaxScaler.html).

## External boundary

The report uses local files only. Activation tests use synthetic records, and the catalog check redirects home away from personal files. Python 3 with PyYAML 6 must be available on PATH.
