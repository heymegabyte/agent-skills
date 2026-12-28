## Decision

Use the highest tier present in the match map. Keep the weighted total unchanged so existing diagnostics remain comparable. The public level drives the wrapper. A negative total can accompany a maximum recommendation when the same task also requests several cosmetic edits.

The repository policy in `docs/deepseek-cost.md` and `rules/model-routing.md` defines these four local labels. OpenCode variants are model-specific. This offline check establishes classification behavior only.

## Research by section

### bin/effort-escalator.py

- Lines 1–28. Document the actual run wrapper, optional hook integration and separation between local recommendations and provider support. [OpenCode CLI](https://opencode.ai/docs/cli/) [OpenCode variants](https://opencode.ai/docs/models/) [Claude effort](https://platform.claude.com/docs/en/build-with-claude/effort) [Hook payloads](https://code.claude.com/docs/en/hooks)
- Lines 29–41. Keep the Python standard library dependency set and stable label order. [Python types](https://docs.python.org/3/library/stdtypes.html) [Python entry points](https://docs.python.org/3/library/__main__.html)
- Lines 42–73. Treat a single maximum signal as sufficient. The local keyword policy controls this threshold. [Claude effort](https://platform.claude.com/docs/en/build-with-claude/effort) [OpenCode variants](https://opencode.ai/docs/models/)
- Lines 74–96. Keep cosmetic tasks at low effort unless a stronger tier matches. [Claude effort](https://platform.claude.com/docs/en/build-with-claude/effort) [Python regex](https://docs.python.org/3/library/re.html)
- Lines 97–112. Separate routine feature recognition from additive diagnostic weights. The length threshold remains a local heuristic. [Claude effort](https://platform.claude.com/docs/en/build-with-claude/effort) [Python types](https://docs.python.org/3/library/stdtypes.html)
- Lines 113–121. Escape literal phrase parts, permit horizontal or vertical whitespace and hyphens between words and retain compound boundaries. [Python regex](https://docs.python.org/3/library/re.html)
- Lines 122–137. Keep a new match map per decision and the four original JSON fields. [Data classes](https://docs.python.org/3/library/dataclasses.html) [JSON decoding](https://docs.python.org/3/library/json.html)
- Lines 138–155. Calculate evidence once, choose the strongest matched tier and apply the length rule only to neutral input. [Python types](https://docs.python.org/3/library/stdtypes.html) [Python regex](https://docs.python.org/3/library/re.html)
- Lines 156–171. Read prompt text before nested fields and prefer executable task text to a tool description. Ignore unrelated hook metadata. [Hook payloads](https://code.claude.com/docs/en/hooks) [Python types](https://docs.python.org/3/library/stdtypes.html)
- Lines 172–188. Support plain text and JSON strings. Ignore numeric metadata without converting large integers. Preserve neutral fallback on deeply nested JSON or unavailable stdin. [JSON decoding](https://docs.python.org/3/library/json.html) [Python exceptions](https://docs.python.org/3/library/exceptions.html) [System streams](https://docs.python.org/3/library/sys.html)
- Lines 189–212. Preserve the classify, hook and levels subcommands along with standard usage errors. [Argument parsing](https://docs.python.org/3/library/argparse.html) [CLI guidelines](https://clig.dev/)
- Lines 213–222. Serialize explicit evidence or one plain label and keep imports free of CLI side effects. [JSON decoding](https://docs.python.org/3/library/json.html) [Python entry points](https://docs.python.org/3/library/__main__.html)

### tests/effort-escalator.test.mjs

- Lines 1–19. Run the Python file under isolated mode with bounded subprocess time and synthetic stdin. [Node subprocesses](https://nodejs.org/api/child_process.html) [Python isolation](https://docs.python.org/3/using/cmdline.html) [Node test runner](https://nodejs.org/docs/latest-v24.x/api/test.html)
- Lines 20–28. Assert exact score, canonical case, match order and a single decisive maximum signal. [Node assertions](https://nodejs.org/api/assert.html) [Python regex](https://docs.python.org/3/library/re.html)
- Lines 29–34. Check multiple high signals and mixed strengths without using a numeric promotion rule. [Node assertions](https://nodejs.org/api/assert.html) [Claude effort](https://platform.claude.com/docs/en/build-with-claude/effort)
- Lines 35–42. Cover separator aliases, compound identifiers, case and suffixes. [Python regex](https://docs.python.org/3/library/re.html) [Node assertions](https://nodejs.org/api/assert.html)
- Lines 43–49. Exercise empty input and both edges of the 1,200-character threshold. [Python types](https://docs.python.org/3/library/stdtypes.html) [Node test runner](https://nodejs.org/docs/latest-v24.x/api/test.html)
- Lines 50–60. Compare direct and nested hook inputs against explicit classify calls. Exclude incidental fields. [Hook payloads](https://code.claude.com/docs/en/hooks) [JSON decoding](https://docs.python.org/3/library/json.html)
- Lines 61–66. Verify incomplete JSON, excessive nesting and oversized numeric metadata. [JSON decoding](https://docs.python.org/3/library/json.html) [Python exceptions](https://docs.python.org/3/library/exceptions.html)
- Lines 67–72. Check the four accepted labels, successful plain output and usage status. [Argument parsing](https://docs.python.org/3/library/argparse.html) [CLI guidelines](https://clig.dev/)
- Lines 73–87. Compare every combination of the current keyword sets via the importable classifier. No provider or wrapper is required. [Python runpy](https://docs.python.org/3/library/runpy.html) [Iterator products](https://docs.python.org/3/library/itertools.html) [Node test runner](https://nodejs.org/docs/latest-v24.x/api/test.html)

## Verification

- The original command failed five of seven fixture groups. Eight groups now pass, including 147 two-tier pairs and 4,410 three-tier combinations.
- All ten legacy [parametrized cases](https://docs.pytest.org/en/stable/how-to/parametrize.html) were replayed directly from `control-plane/tests/test_effort_escalator.py` using the local Python interpreter. Pytest itself was unavailable in the offline environment.
- Ruff lint and formatting checks passed. No model calls or live hook installation were performed.
