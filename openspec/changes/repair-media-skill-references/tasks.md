## 1. Media resources

- [x] 1.1 Inspect five guides and their upstream paths against the release tree.
- [x] 1.2 Repair missing resources and stale workflow details.
- [x] 1.3 Verify linked Git objects, absent resources, local policy preservation and specification.

## Verification

- Baseline failed on missing launcher instructions. After fixes the five guides linked 24, 20, 9, 15 and 18 upstream paths respectively in the order listed in design.md.
- Checked all 66 distinct paths against the [complete revision tree](https://api.github.com/repos/heygen-com/hyperframes/git/trees/ce3f965242b5bf398cb0f82fedb5ed8816c924f3?recursive=1). Fetched each raw file and verified the SHA-1 of the Git blob header plus bytes against its tree entry.
- Checked the guides for obsolete comparison helpers, unlinked reference paths and changes to the local dispatch sections. No discrepancies remained.
- A temporary Git fixture confirmed sparse checkout, detached revision, retained root manifest, omitted unrelated files and both absolute script paths from a separate project directory.
- Strict OpenSpec validation and Git whitespace checks passed. No live plugin installation, media generation, upstream script execution or paid requests were performed.
