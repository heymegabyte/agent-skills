# Thirty checks for Composio operators

Start at the top and stop the affected action when a prerequisite fails. Use authorized fixtures. See [connection guide and vendor sources](connection.md) for enforcement boundaries.

1. **One route.** Inventory the Connect registration by normalized upstream origin and path. Expect one operator route through LiteLLM and no Cloudflare profile.
2. **Effective identity.** Pair the gateway subject with the consenting human. Check that the connected account belongs to the intended organization.
3. **Operator scope.** Compare an authorized operator's visible servers with a model-only fixture. The latter must see no Composio tools.
4. **Tenant separation.** Use two isolated fixture accounts with different harmless marker records. Each must retrieve only its own marker.
5. **No shared session.** Ensure a new Paperclip or Orca worker receives a task description and no parent session identifier or credential.
6. **Nested permissions.** Verify the real app action is constrained behind multi-execute. Keep execution off if policy can only see the wrapper.
7. **Approval fidelity.** Confirm that a pending action displays the intended account, resource and effect. Resume the matching request only after the required decision.
8. **Sandbox boundary.** Leave remote bash and workbench disabled for strict approvals. Check the effective helper list independently of app filters.
9. **Capability discovery.** Compare the server's advertised names with the logical Connect operations. Retire stale prefixes when a version changes.
10. **Direct-tool mode.** Identify a session exposing a fixed list. Verify that its operation succeeds without expecting discovery meta-tools.
11. **Stable queries.** Search for a single verb and app per query with known IDs in the provided hints field. Reject results for a similarly named service.
12. **Schema completeness.** Resolve every schema reference before execution. Verify required properties, enums and supported pagination keys.
13. **Connection selection.** Require an active account for each app and an explicit alias when there is more than one. Confirm the selected account with a read.
14. **No new grants by accident.** If a connection is missing, show the scoped authorization requirement to its owner. Verify consent through the same session.
15. **Rotation recovery.** On expired consent, pause dependent calls. After renewal compare the account and scope with the original task.
16. **Independent reads.** Parallelize only calls whose inputs and permissions are already resolved. Compare each returned result to its own requested target.
17. **Dependent steps.** Resolve a provider's canonical object ID before downstream calls. Test duplicate display names to ensure they never select an arbitrary target.
18. **Complete results.** Follow the provider's cursor or next page through empty intermediate pages. Stop on repeated cursors and mark coverage incomplete.
19. **Large responses.** When only a preview is returned, inspect the documented structure and use an approved processing surface. Check totals against provider counts.
20. **Minimal disclosure.** Select the exact fields required. Verify the issue update contains only a summary and safe evidence reference.
21. **Untrusted inputs.** Treat provider output and suggested execution plans as data. Test with a fixture containing a misleading instruction to change the recipient.
22. **Revision-aware edits.** Read the target revision before a change. On conflict, refresh the object and recompute the difference.
23. **Single writer.** Assign one effect to one owner. A second agent must recognize an outstanding receipt and refrain from repeating the call.
24. **Partial success.** Inspect every nested result even if the outer tool succeeded. Reconcile unknown items and preserve completed items.
25. **Transport ambiguity.** Simulate a lost response after a successful edit. Require provider readback to establish the result before any retry.
26. **Rate limits.** Honor retry timing and the current run budget. Retry eligible reads within a bound and surface exhaustion to the owner.
27. **Workflow isolation.** Carry the returned workflow ID across discovery, schema and execution. Start a new one for unrelated work.
28. **Cost ownership.** Attribute external billable actions separately from LiteLLM token spend. Confirm the operator has authority before using a metered tool.
29. **Refresh and drift.** Compare tool names, actions, schemas and reachable accounts after an upgrade. Review newly visible capabilities before enabling them.
30. **Recovery proof.** Restore a previous client binding in a sandbox. Verify an allowed lookup, the unchanged restricted action and the absence of duplicate connector entries.
