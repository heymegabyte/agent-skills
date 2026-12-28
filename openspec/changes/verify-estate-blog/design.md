## Source review

- Lines 1–116 use [Node entry detection](https://nodejs.org/api/esm.html#importmetamain) to refuse legacy writes independently of optional renderer packages.
- Lines 117–544 supply topic suggestions. The test traverses every catalog entry and confirms that a proposal cannot authorize publication. Individual topic claims are unverified. [Google's content guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) informs this distinction.
- Read metadata from the selected physical project using [lstat](https://nodejs.org/api/fs.html#fslstatsyncpath-options). Lines 545–623 use [CommonMark fence rules](https://spec.commonmark.org/0.31.2/#fenced-code-blocks) for the local prose heuristic. Counts do not establish publication quality.
- Lines 624–868 check [document digests](https://nodejs.org/api/crypto.html#hashupdatedata-inputencoding), editorial scope and [Slate child structure](https://docs.slatejs.org/concepts/02-nodes). The owner supplies independent approval and release records. Digest checks establish byte equality only.
- Keep calendar dates. For instants use the [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339#section-5.6) subset with seconds, an explicit offset and up to millisecond precision. This avoids [host-dependent local time parsing](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-date.parse).
- Lines 869–1013 load the workspace renderer and style the article and editor. Reject repeated bibliography numbers in the document so each source has a [unique fragment target](https://html.spec.whatwg.org/multipage/dom.html#the-id-attribute).
- Lines 1014–1158 describe the current page. Use only supplied image sizes in [Open Graph](https://ogp.me/#structured), remove disabled creation links and label untagged cards with the actual desk.
- Lines 1159–1302 preserve the [figure description](https://www.w3.org/WAI/tutorials/images/complex/), show same-desk siblings, retain contents links without a Markdown level-two heading and include [source URLs](https://schema.org/citation).
- Reconcile the article [ImageObject](https://schema.org/ImageObject) in the [Google article graph](https://developers.google.com/search/docs/appearance/structured-data/article). Match the exact hero URL and leave unrelated images unchanged.
- Lines 1303 onward give a new editor its own [canonical route](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) and return path. No owner identity is inferred from markup.

## Evidence and boundaries

- Four failing cases reproduced before correction. Synthetic theme modules model the inherited dimensions from the local theme.tools blog package. The new tests and existing editorial readback tests pass offline.
- Local theme.tools at 31cb613c3 also produced the expected article graph with 640×480 and unknown dimensions. Shared package source was unchanged. The adapter still expects trusted editorial markup.
- No provider, production site, editor backend or live repository publication was exercised. Responsive layout, source availability and actual asset bytes need separate owner-side checks.
