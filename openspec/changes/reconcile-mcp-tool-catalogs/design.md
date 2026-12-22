# Catalog verification

- Treat [tools/list](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) as the advertised interface. Preserve existing names, order and the eight checked-in filters. Flag legacy names outside the recommended portable character set.
- Use the [Babel TypeScript parser](https://babeljs.io/docs/babel-parser) on source text. Inspect literal manifests, local definitions, grouped factory calls and handler dispatch without evaluating modules. Unknown shapes or incomplete coverage require a diagnostic.
- Validate top-level [JSON Schema properties and required names](https://json-schema.org/understanding-json-schema/reference/object) against declared [Zod shapes](https://zod.dev/api). Distinguish unsupported shapes from verified facts.
- Keep reversible pruning per rules/root-cause-validator-findings.md. Classify disabled branches separately. Match active tools to handlers and identify schema drift without invoking any handler.
- Test mutation cases in temporary directories. Pin the original ordered names and verify documentation and registry drift. Use [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/) for the parser dependency.
- A single owner integrates the shared parser and its consumers. Independent review checked the pruning contract, current tool counts and documentation.

## Interpreting changes in tool counts

Compare names by server and revision before diagnosing a mismatch. Revision `33d9d481` retired five unsupported Bitwarden item operations in each variant. That accounts for the change from 713 tools at `0950da26` to 703 at `aa9a9467`. The latter count includes both custom servers.
