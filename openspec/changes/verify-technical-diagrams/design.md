# Review one order lookup across formats

The previous text fallback required Unicode and the screenshot command captured Mermaid source. Keep a plain-text view and three Mermaid views together. Restrict extraction to this tutorial's ordered fences. The CLI handles syntax validation and rendering.

## Section research

### 12-media-orchestration/technical-diagramming.md

- Lines 1–9. Keep the scope on text-based technical documentation and reviewable exports. [github.com mermaid-cli](https://github.com/mermaid-js/mermaid-cli), [d2lang.com exports](https://d2lang.com/tour/exports/).
- Lines 10–16. Check renderer capabilities in the target host and retain the editable scene. [docs.github.com creating-diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams), [docs.gitlab.com markdown](https://docs.gitlab.com/user/markdown/), [plus.excalidraw.com export](https://plus.excalidraw.com/docs/sdk/excalidraw/api/utils/export), [d2lang.com exports](https://d2lang.com/tour/exports/).
- Lines 17–25. Distinguish printable ASCII from Unicode glyphs of variable display width. [www.rfc-editor.org rfc20](https://www.rfc-editor.org/rfc/rfc20.html), [www.unicode.org tr11](https://www.unicode.org/reports/tr11/).
- Lines 26–29. Use the documented declaration for each specialized view. [mermaid.js.org classDiagram](https://mermaid.js.org/syntax/classDiagram.html), [mermaid.js.org stateDiagram](https://mermaid.js.org/syntax/stateDiagram.html), [mermaid.js.org gantt](https://mermaid.js.org/syntax/gantt.html), [mermaid.js.org c4](https://mermaid.js.org/syntax/c4.html).
- Lines 30–41. Give each edge a verb and each view a title and description. [mermaid.js.org flowchart](https://mermaid.js.org/syntax/flowchart.html), [mermaid.js.org accessibility](https://mermaid.js.org/config/accessibility.html).
- Lines 42–62. Use alternative branches for a successful read and a missing record. [mermaid.js.org sequenceDiagram](https://mermaid.js.org/syntax/sequenceDiagram.html), [mermaid.js.org accessibility](https://mermaid.js.org/config/accessibility.html).
- Lines 63–74. Distinguish mandatory items from optional product participation and explain identifying relationships. [mermaid.js.org entityRelationshipDiagram](https://mermaid.js.org/syntax/entityRelationshipDiagram.html), [mermaid.js.org accessibility](https://mermaid.js.org/config/accessibility.html).
- Lines 75–98. Validate the complete set of Markdown sources before exclusive writes. [nodejs.org fs](https://nodejs.org/api/fs.html), [developer.mozilla.org matchAll](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/matchAll).
- Lines 99–109. Pin the renderer and rebuild with a lockfile. [github.com mermaid-cli](https://github.com/mermaid-js/mermaid-cli), [docs.npmjs.com npm-ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/).
- Lines 110–118. Separate terminal screenshots from diagram exports. [github.com freeze](https://github.com/charmbracelet/freeze), [d2lang.com connections](https://d2lang.com/tour/connections/), [d2lang.com exports](https://d2lang.com/tour/exports/).
- Lines 119–124. Check labels, color independence, image equivalents and routing to the local media guide. [www.w3.org complex](https://www.w3.org/WAI/tutorials/images/complex/), [www.w3.org use-of-color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html), [www.w3.org non-text-contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html), [www.w3.org contrast-minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).

### tests/technical-diagrams.test.mjs

- Lines 1–20. Read the catalog example and capture all exclusive writes in memory. [nodejs.org fs](https://nodejs.org/api/fs.html), [nodejs.org test](https://nodejs.org/api/test.html).
- Lines 21–27. Check printable characters and the fallback width budget. [www.rfc-editor.org rfc20](https://www.rfc-editor.org/rfc/rfc20.html), [nodejs.org assert](https://nodejs.org/api/assert.html).
- Lines 28–44. Check equivalent extracted bytes, relationships, accessibility and read outcomes. [mermaid.js.org accessibility](https://mermaid.js.org/config/accessibility.html), [mermaid.js.org entityRelationshipDiagram](https://mermaid.js.org/syntax/entityRelationshipDiagram.html), [nodejs.org assert](https://nodejs.org/api/assert.html).
- Lines 45–53. Reject missing descriptions, missing fences and repeated types. [nodejs.org assert](https://nodejs.org/api/assert.html), [nodejs.org test](https://nodejs.org/api/test.html).

## External boundary

The local Node 24 extraction and Mermaid CLI 12.2.0 run produced three SVGs with nonempty view boxes, titles and descriptions in Chrome. Offline tests run against the packed guide with a separate test harness. They do not verify hosted previews, D2 rendering or slide imports.
