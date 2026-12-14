# Keep router search results current

Index reuse checks only the body while vector inputs also include the name and description. Rebuilds can leave old triggers, deleted rows and malformed vectors in circulation.

High priority for routing correctness. Codex owns the local Python changes, tests and documentation. Use the repository parser and temporary databases. All vector calls in tests use fixtures.
