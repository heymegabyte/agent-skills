## Source and limits

The untracked working files under the editable agent-skills checkout matched all three claimed SHA-256 values. The referenced editable commit 7c807128 exists in that clone but does not contain these paths. Neither the capture time nor reviewer identity is proven by matching content.

## Replay

Run `REQUIRE_ARCHIVE_HISTORY=1 node --test tests/architecture-inventory.test.mjs tests/archive-revisions.test.mjs` in a full checkout. Set `REVIEW_INPUT_DIR` to the original change directory for an additional byte comparison.

The fixture stores zero-based line edits against 04490ce5. Expand the trace with two-space JSON indentation and one trailing newline first. Use raw candidate bytes for the other two files. Apply edits from the end to preserve indexes. Check original claims before comparing JSON values.

## Findings

The schema and remediation report differ from b57f593c only in whitespace. The trace has 22 changed records relative to 04490ce5. Twenty differ only in 26 evidence digest fields. Task 10.4 is proposed and unverified with an active blocker. Task 10.5 has different blocker instructions.

The existing archive verifier still reports three historical revision conflicts. Keep that result. Content recovery does not place the files in the reviewed commit, establish review order or prove release readiness.
