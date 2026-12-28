## Review contract

The scanner identifies text for human review. It can establish a shared tool or phrase but cannot establish whether two instructions apply to the same actor, task or deployment. No file-specific exemptions are used.

Compare reports by file and physical line pair. The baseline had 1,303 pairs. The revised scan retains 228 pairs and finds 155 additional pairs. Review removed and added evidence separately. A smaller total alone does not establish better detection.

The remaining high-confidence match concerns OpenSpec authorship in `agent-provider-policy.md` and `improvement-audit.md`. Both reserve architecture for frontier providers and exclude OpenCode from authorship. Keep the evidence visible because actor scope requires interpretation.

## Implementation evidence

### bin/audit-contradictions.mjs

- Lines 1–39. Keep explicit directive vocabulary and modal distinctions. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc2119.html).
- Lines 40–63. Mask inline code by matching delimiter width and preserving offsets. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/).
- Lines 64–79. Look ahead for a new directive before splitting coordinated phrases. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Lookahead_assertion).
- Lines 80–95. Classify each matched action and its preceding modifiers in order. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/matchAll).
- Lines 96–106. Require a direct tool selection and explicit Material UI wording. [mui.com](https://mui.com/material-ui/getting-started/).
- Lines 107–129. Compare distinct nearby words and retain directive-centered excerpts. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 130–134. Reject malformed input before the comparison. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/TextDecoder/fatal).
- Lines 135–170. Exclude fenced examples and comments while retaining physical lines. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/).
- Lines 171–195. Compare explicit choices and opposing policies with shared subjects. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc2119.html).
- Lines 196–228. Index adjacent clauses by subject and retain the strongest evidence per pair. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map).
- Lines 229–255. Preserve advisory output and command-line failures. [nodejs.org](https://nodejs.org/api/util.html).

### tests/contradiction-audit.test.mjs

- Lines 1–28. Run isolated CLI fixtures and inspect both status and report. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 29–46. Exercise Markdown exclusions and source locations. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/).
- Lines 47–62. Check competing vendors and negated actions. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc2119.html).
- Lines 63–79. Keep piped results complete and fail on unavailable inputs. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 80–94. Distinguish product vocabulary from ordinary language. [mui.com](https://mui.com/material-ui/getting-started/).
- Lines 95–124. Test clause boundaries with positive and negative evidence. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Lookahead_assertion).
- Lines 125–143. Verify polarity and strongest evidence per line pair. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 144–157. Exercise invalid metadata and list-contained code fences. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/).
- Lines 158–173. Keep double negatives and direct bans distinct. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc2119.html).
- Lines 174–196. Check excerpts, formatting and vendor qualifiers. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 197–220. Compare all 6,400 cross-file combinations for 16 tool names and five actions. [Node tests](https://nodejs.org/api/test.html).
