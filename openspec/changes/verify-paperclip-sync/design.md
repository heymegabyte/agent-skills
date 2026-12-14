## Registration inputs

- Check all 48 local project IDs for uniqueness and each repository, assignee and branch link for consistency. [GitHub branch links](https://docs.github.com/en/repositories/working-with-files/using-files/getting-permanent-links-to-files) are mutable. The local mapping cannot prove a remote branch, agent or project exists.
- Match whole specialist terms. A build guide should not count as a UI project because of two letters inside a word.
- Parse declarations from both artifacts and reject conflicting forbidden names. Missing authorship is undeclared. Registration does not grant architect authority. Assignment validation remains a separate workflow.
- Count a documented subset of [GitHub task list items](https://github.github.com/gfm/#task-list-items-extension-) outside fenced examples, with nonempty text and a list marker. The count describes checklist progress only. It cannot verify delivery.

## Reconciliation

- The [Paperclip CLI](https://docs.paperclip.ing/reference/cli/issue/) supports project-scoped issue listing, full issue reads and partial updates. Its text matcher runs locally. Require the exact marker at the start of a title.
- The [Issues API](https://docs.paperclip.ing/reference/api/issues/#list-issues) defaults to 500 results. Since this CLI path exposes no continuation headers, stop on a full page. A company-scoped lookup is limited to records visible to that caller.
- Consume [JSON output](https://docs.paperclip.ing/reference/cli/output-and-scripting/) only. Failed, malformed or incomplete discovery cannot authorize a create. A valid creation date sorts ahead of a [failed date parse](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse), with ID as the tie-break.
- Fetch the canonical issue again before writing. Preserve human notes from the marker onward, existing workflow status, priority and assignee. Preserve unmarked descriptions outside the generated template. Leave other matching issues unchanged and report their IDs.
- An identical title and body skip the mutation. For writes, require readback of the same company, project, ID, title and body. Claim only that reconciliation. A lost response requires inspection before retrying.

## Transport and limits

- One [flock](https://man7.org/linux/man-pages/man1/flock.1.html) reservation covers discovery through readback on the configured host. Other clients may still edit concurrently.
- Pass the [self-contained functions](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/toString) via [child process stdin](https://nodejs.org/api/child_process.html#child_processexecfilesyncfile-args-options) to Node. Invoke the CLI with argument arrays. The host uses Node's native TypeScript execution on the calling side and CommonJS on the receiving side.
- [Strict CLI parsing](https://nodejs.org/api/util.html#utilparseargsconfig) rejects invalid flags. Successful dry runs report zero delivery. Synthetic commands test the actual serialized program and readback protocol. They do not verify remote shell setup, file locking or live service availability.

## Delivery boundary

- New issues enter todo even with all checkboxes marked. Status transitions require separate delivery evidence. The issue description grants no additional authority for external actions or publication.
- The triad summary records every requested target. A valid dry run can succeed while delivery remains false. A missing target, a failed registration or an empty target list makes the aggregate unsuccessful and the CLI exits nonzero.
