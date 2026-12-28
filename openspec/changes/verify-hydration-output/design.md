# Hydration output review

## Decisions and evidence

The table identifies reviewed sections in `bin/prompt-hydrator.ts`, first at revision `419eb890` and then in this change. Each source informs the named behavior. Product-specific heuristics remain local decisions.

| Base lines | Revised lines | Evidence and decision |
| --- | --- | --- |
| 171–179, 664–695 | 171–179, 664–701 | [Web search sources](https://developers.openai.com/api/docs/guides/tools-web-search/#sources) distinguish retrieved references from a request for research. [Word boundaries](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Word_boundary_assertion) support bounded English phrase matching. Recognize direct web searches and explicit requests for research in focused edits. |
| 1218–1223, 1392–1400, 1501–1584 | 1224–1229, 1398–1406, 1507–1611 | [CommonMark fenced code blocks](https://spec.commonmark.org/0.31.2/#fenced-code-blocks) consume later sections if left open. [String.matchAll](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/matchAll) iterates backtick runs to choose a longer fence. Render the diagnostic text once and retain the requirement ID. |
| 1586–1609 | 1613–1637 | [Web search source metadata](https://developers.openai.com/api/docs/guides/tools-web-search/#sources) informs separate reporting of requested work and accepted receipts. Both reports share one summary. |
| 1837–1882, 1884–1895 | 1865–1911, 1913–1924 | [Node argument handling](https://nodejs.org/api/process.html#processargv) leaves argument dependencies to the CLI. Require the cascade flag for export before hydration and document nesting in help. |
| 1915–1946 | 1944–1978 | [Node exit codes](https://nodejs.org/api/process.html#processexitcode) allow errors to drain diagnostics. Throw through the existing catch when generation is blocked. Keep optional previews available for the hook in `bin/prompt-hydration-hook.mjs`. |

## Verification and limits

- [Node child processes](https://nodejs.org/api/child_process.html#child_processspawnsynccommand-args-options) support isolated stdin, exit status and separate output channels in `tests/hydrator-contract.test.ts` lines 1–62.
- All three regression tests failed before implementation. The related suite passed 59 tests in a temporary home with Node and Bun. Strict TypeScript passed.
- Routing is an English heuristic. Recognized negative phrases suppress the added signal. The existing material and risk rules still apply.
- No live providers ran. This review covers routing and presentation, CLI parsing and export outcomes. It leaves broker execution and domain-specific policy claims outside these receipts.
