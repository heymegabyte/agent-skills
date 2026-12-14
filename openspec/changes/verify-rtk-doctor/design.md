## Doctor evidence review

The ranges below cover control-plane/rtk-doctor.py. Baseline 55bfce85 appears first, followed by the revised lines.

- 1–62 → 1–62. Check executable selection, pinned bytes and the version banner against [archive member handling](https://docs.python.org/3/library/tarfile.html) and [subprocess status and timeout semantics](https://docs.python.org/3/library/subprocess.html). Version checks alone cannot establish provenance.
- 63–144 → 63–190. Compare [JSONC settings](https://opencode.ai/docs/config/), the [plugin schema](https://opencode.ai/config.json) and [ordered plugin directives](https://opencode.ai/docs/plugins/). Validate every legacy string or two-item tuple and every current package object. Match exact managed IDs and global wildcards in source order.
- 151–202 and layout constants 145–150 → 191–254. [Claude hook settings](https://code.claude.com/docs/en/hooks) can disable declared hooks. Treat duplicate managed entries as ambiguous for this single-owner profile. Do not infer policy at another settings level.
- 203–310 → 255–362. Check manifests, paths and installed bytes against [Git tree entries](https://git-scm.com/docs/git-ls-tree), [committed blobs](https://git-scm.com/docs/git-cat-file) and [regular file modes](https://docs.python.org/3/library/stat.html).
- 311–373 → 363–421. Preserve [last matching permission precedence](https://opencode.ai/docs/permissions/). Use the same plugin parsing for launcher output and disk. A reference cannot establish successful execution.
- 374–457 → 422–505. Review aggregate states for the selected session tree, retained log and Claude observations. Preserve [SQLite failures](https://docs.python.org/3/library/sqlite3.html) as unavailable and distinguish no filtered commands from a missing observation.
- 458–546 → 506–603. Keep [prerelease versions](https://semver.org/) separate from qualified versions. Match [prompt construction](https://raw.githubusercontent.com/openai/codex/main/codex-rs/cli/src/main.rs#L2097-L2151) and [input text](https://raw.githubusercontent.com/openai/codex/main/codex-rs/protocol/src/models.rs) after decoding. Accept the existing plain-string array fixture only with a complete marker element.
- 547–578 → 604–635. [Antigravity CLI](https://antigravity.google/docs/cli-reference) exposes the model catalog. Listing a model provides no login or execution proof.
- 579–634 → 636–693. Compare [executable lookup](https://docs.python.org/3/library/shutil.html) and [gateway plugin paths](https://docs.openclaw.ai/tools/plugin) against the selected runtime. Reject mapping keys masquerading as path lists.
- 635–682 → 694–741. Review [RTK filtering](https://www.rtk-ai.app/), local trust digest comparison and [temporary child cleanup](https://docs.python.org/3/library/tempfile.html). The exact trust output format remains a local fixture contract.
- 683–860 → 742–922. For explicitly supplied empty strings use [argument errors](https://docs.python.org/3/library/argparse.html). Check exit behavior and sibling evidence in the same invocation.

## Shared inputs and verification

- [Python JSON defaults](https://docs.python.org/3/library/json.html) permit duplicate keys and nonstandard numbers. Reject both in configuration and prompt evidence. Translate [excessive nesting](https://docs.python.org/3/library/exceptions.html) into a local parse failure.
- In control-plane/tests/test_rtk_doctor.py, lines 1–36 isolate paths and synthetic launchers. Lines 37–63 cover plugin formats, 64–88 gateway paths and combined status, 89–111 malformed JSON and hooks, 112–138 prompt shape and CLI selection.
- Offline tests cover parsing, local Git and fixtures only. Runtime plugin loading, full multi-file configuration merging, provider calls and live account state remain unobserved. Current package references alone cannot confirm this repository's managed file adapter.
