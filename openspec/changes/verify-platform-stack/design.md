# Verify catalog declarations

## Decision

Use a fixed set of scoped library names per governed tier. Compare membership without imposing order. Check boolean identities explicitly because Python treats numeric zero and false as equal. Keep the existing platform pack order and rule review dates.

The file checks describe intended npm inclusion. Only an actual package archive can prove shipped bytes. No provider or host state is inferred.

## Section research

### reference/platform-stack.json

- Lines 1–3. Review metadata is a calendar date and does not guarantee freshness. [date](https://docs.python.org/3/library/datetime.html).
- Lines 4–13. The governed product set excludes migration sources. [spec](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 14–23. Preserve rule order and validate each module's pack membership. [yaml](https://yaml.org/spec/1.2.2/).
- Lines 24–27. Distribution references link prompt, research and upstream files to the product scope. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 28–30. Keep the builder choice separate from the agent runtime. [bolt](https://github.com/stackblitz-labs/bolt.diy).
- Lines 31–31. Agent events use the chosen interaction protocol. [agui](https://docs.ag-ui.com/introduction).
- Lines 32–32. The generative interface uses a constrained catalog. [jsonui](https://json-render.dev/docs).
- Lines 33–33. Portable interactive tools have a distinct interface contract. [mcp](https://modelcontextprotocol.io/docs/extensions/apps).
- Lines 34–34. Keep the default authentication choice scoped to the declared products. [auth](https://www.better-auth.com/docs/introduction).
- Lines 35–35. Retrieval uses the selected Cloudflare service. [search](https://developers.cloudflare.com/ai-search/).
- Lines 36–36. Preserve the chosen rich content framework. [plate](https://platejs.org/docs).
- Lines 37–37. Node diagrams have a separate rendering dependency. [flow](https://reactflow.dev/learn).
- Lines 38–38. Video generation remains a governed choice. [rem](https://www.remotion.dev/docs/).
- Lines 39–40. These names declare ownership. They supply no live configuration evidence. [inf](https://infisical.com/docs/documentation/getting-started/introduction).
- Lines 41–42. The shared package namespace identifies the integrations owner. [scope](https://docs.npmjs.com/cli/v11/using-npm/scope/).
- Lines 43–45. Workflow and social capabilities belong in shared packages. [workflow](https://developers.cloudflare.com/workflows/).
- Lines 46–53. Compare the five core workspace names as an unordered group. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 54–70. The fifteen service packages retain their scoped identities. [scope](https://docs.npmjs.com/cli/v11/using-npm/scope/).
- Lines 71–81. Keep the eight foundation libraries separate from the service group. [scope](https://docs.npmjs.com/cli/v11/using-npm/scope/).
- Lines 82–86. Prior defaults describe migrations and cannot replace the current choice. [auth](https://www.better-auth.com/docs/introduction).
- Lines 87–93. Immutable releases and no consumer forks are local catalog constraints. [semver](https://semver.org/).
- Lines 94–102. The seven observability entries declare distinct roles. This check sends no telemetry. [trace](https://developers.cloudflare.com/workers/observability/traces/).
- Lines 103–115. Preserve all eleven required checks, including adoption and rollback. [slsa](https://slsa.dev/spec/v1.2/provenance).
- Lines 116–124. Status names form a unique vocabulary, independent of progress in any one product. [spec](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 125–131. The dated Langfuse action is a review reminder. It does not prove a completed migration. [date](https://docs.python.org/3/library/datetime.html).
- Lines 132–136. A reviewed revision alone cannot prove host synchronization. [git](https://git-scm.com/docs/gitrevisions).
- Lines 137–143. Require referenced assets in the declared distribution. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).

### scripts/check-platform-policy.py

- Lines 1–13. The command uses only standard library modules. [arg](https://docs.python.org/3/library/argparse.html).
- Lines 14–19. Compare runtime and interface choices against the declared policy. [agents](https://developers.cloudflare.com/agents/).
- Lines 20–26. Keep retrieval, editing and media decisions independent. [search](https://developers.cloudflare.com/ai-search/).
- Lines 27–31. Validate all four ownership and shared engine declarations. [scope](https://docs.npmjs.com/cli/v11/using-npm/scope/).
- Lines 32–33. Identify core packages by their names under the common namespace. [scope](https://docs.npmjs.com/cli/v11/using-npm/scope/).
- Lines 34–50. Pin service package membership separately so equal-size substitutions fail. [scope](https://docs.npmjs.com/cli/v11/using-npm/scope/).
- Lines 51–61. Reject utilities assigned to the wrong tier. [scope](https://docs.npmjs.com/cli/v11/using-npm/scope/).
- Lines 62–76. Compare gate and status labels without relying on ordering. [spec](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 77–86. Require every observability role to be represented. [trace](https://developers.cloudflare.com/workers/observability/traces/).
- Lines 87–97. Catalog and synchronization settings include booleans that need exact type checks. [types](https://docs.python.org/3/library/stdtypes.html).
- Lines 98–106. Scope remains an exact set of seven products. [spec](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 107–116. Expected review dates belong to individual modules. [date](https://docs.python.org/3/library/datetime.html).
- Lines 117–121. The two entrypoints must link the scoped rule. [md](https://agents.md/).
- Lines 122–130. Use object pair hooks to catch duplicate names before parsing loses them. [json](https://docs.python.org/3/library/json.html).
- Lines 131–139. Test element types before constructing a set. Compare both length and membership. [types](https://docs.python.org/3/library/stdtypes.html).
- Lines 140–147. Round-trip the review date to reject invalid dates and noncanonical representations. [date](https://docs.python.org/3/library/datetime.html).
- Lines 148–156. Check all required controls with their exact expected types. [types](https://docs.python.org/3/library/stdtypes.html).
- Lines 157–163. Validate tier names and the complete scoped package names. [scope](https://docs.npmjs.com/cli/v11/using-npm/scope/).
- Lines 164–170. Missing or malformed choices produce field-level diagnostics. [types](https://docs.python.org/3/library/stdtypes.html).
- Lines 171–184. Resolve references relative to the fixture or repository and accumulate read errors. [path](https://docs.python.org/3/library/pathlib.html).
- Lines 185–194. Parse objects and report unsupported top-level types. [json](https://docs.python.org/3/library/json.html).
- Lines 195–208. Check the schema, migration sources, ordering and upstream target before file checks. [types](https://docs.python.org/3/library/stdtypes.html).
- Lines 209–220. Inspect the repository's simple pack and frontmatter conventions for ownership and review dates. [re](https://docs.python.org/3/library/re.html).
- Lines 221–224. Reject unrecognized entries in the platform pack. [yaml](https://yaml.org/spec/1.2.2/).
- Lines 225–232. Verify prompt, research and upstream references. [path](https://docs.python.org/3/library/pathlib.html).
- Lines 233–241. Reject duplicates and omitted distribution items. [spec](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 242–244. Require the platform policy reference in both entrypoints. [md](https://agents.md/).
- Lines 245–250. Validate the shape of upstream revision pins and preserve explicit reuse review. [git](https://git-scm.com/docs/gitrevisions).
- Lines 251–262. Check the files list before iterating mandatory distribution inputs. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 263–266. Case-sensitive matching estimates inclusion. Archive checks remain separate. [fn](https://docs.python.org/3/library/fnmatch.html).
- Lines 267–275. Require the package script to invoke this validator. [npmtest](https://docs.npmjs.com/cli/v11/using-npm/scripts/).
- Lines 276–284. Resolve the default repository and the optional fixture root. [arg](https://docs.python.org/3/library/argparse.html).
- Lines 285–293. Return a failing process status for invalid declarations and limit the success claim to wiring. [arg](https://docs.python.org/3/library/argparse.html).

### scripts/test_platform_policy.py

- Lines 1–18. Load the actual hyphenated script through a module specification. [import](https://docs.python.org/3/library/importlib.html).
- Lines 19–26. Register cleanup before building the fixture. [temp](https://docs.python.org/3/library/tempfile.html).
- Lines 27–37. Copy policy inputs into an isolated repository layout. [shutil](https://docs.python.org/3/library/shutil.html).
- Lines 38–43. Read and rewrite only the targeted fixture. [json](https://docs.python.org/3/library/json.html).
- Lines 44–55. Check the original configuration and independently mutate every mandatory choice. [test](https://docs.python.org/3/library/unittest.html).
- Lines 56–68. Exercise missing tiers, package collisions and malformed catalog settings. [test](https://docs.python.org/3/library/unittest.html).
- Lines 69–81. Check governance lists, field types, distribution references and calendar errors. [test](https://docs.python.org/3/library/unittest.html).
- Lines 82–85. Swap two entries without changing either tier size. [types](https://docs.python.org/3/library/stdtypes.html).
- Lines 86–91. Accept reordering within one library tier. [test](https://docs.python.org/3/library/unittest.html).
- Lines 92–96. Use raw input to preserve a repeated JSON member for detection. [json](https://docs.python.org/3/library/json.html).
- Lines 97–104. Reject a no-op check and malformed package metadata. [npmtest](https://docs.npmjs.com/cli/v11/using-npm/scripts/).
- Lines 105–116. Require the supported integer version and full scope. [types](https://docs.python.org/3/library/stdtypes.html).
- Lines 117–128. Retired products, duplicates and missing migration sources must fail. [spec](https://json-schema.org/understanding-json-schema/reference/array).
- Lines 129–136. Check ordered rule membership and the platform pack path. [yaml](https://yaml.org/spec/1.2.2/).
- Lines 137–146. Remove a cross-pack member and verify the owning pack is named. [test](https://docs.python.org/3/library/unittest.html).
- Lines 147–155. Check both distributed prompt omission and missing pack membership. [npm](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 156–164. Detect incorrect frontmatter and missing package file declarations. [re](https://docs.python.org/3/library/re.html).
- Lines 165–174. Remove each entrypoint reference and the research document in temporary fixtures. [path](https://docs.python.org/3/library/pathlib.html).
- Lines 175–182. Check invalid syntax separately from mutable revision names. [json](https://docs.python.org/3/library/json.html).
- Lines 183–190. Preserve explicit upstream review and reject out-of-root source paths. [path](https://docs.python.org/3/library/pathlib.html).
- Lines 191–193. Support direct unittest execution. [test](https://docs.python.org/3/library/unittest.html).
