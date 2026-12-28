# Static typography evidence

The previous checker accepted script text, longer names and an absent logo. Use the existing HTML parser and a pinned CSS parser to inspect emitted declarations, role tokens and Google stylesheet links. Prefer dist when present. For a flat export supply only the output directory.

Count declared families and imports as static evidence. Dynamic styles, variable substitution, conditional rules, remote availability, glyph fallback and actual role assignment require browser inspection. Missing inferred names remain warnings. Empty specifications now fail.

## Section research

### 15-site-generation/validate-typography.mjs

- Lines 1–12. Separate parsed family records from browser loading. [github.com csstree](https://github.com/csstree/csstree), [parse5.js.org parse5.js.org](https://parse5.js.org/), [www.w3.org css-fonts-4](https://www.w3.org/TR/css-fonts-4/).
- Lines 13–24. Parse repeated family parameters, variants and legacy lists without fetching resources. [nodejs.org url](https://nodejs.org/api/url.html), [developers.google.com getting_started](https://developers.google.com/fonts/docs/getting_started), [developers.google.com css2](https://developers.google.com/fonts/docs/css2).
- Lines 25–44. Use grammar boundaries for shorthand, decoded identifiers and complete custom role values. [developer.mozilla.org font](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/font), [developer.mozilla.org font-family](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/font-family), [www.w3.org css-syntax-3](https://www.w3.org/TR/css-syntax-3/), [github.com csstree](https://github.com/csstree/csstree), [developer.mozilla.org var](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/var).
- Lines 45–55. Inspect declarations and import nodes rather than concatenated files. [github.com parsing.md](https://github.com/csstree/csstree/blob/master/docs/parsing.md), [github.com traversal.md](https://github.com/csstree/csstree/blob/master/docs/traversal.md), [developer.mozilla.org @import](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@import), [developer.mozilla.org @font-face](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@font-face).
- Lines 56–67. Read style attributes, style elements and stylesheet relationships from parsed HTML. [parse5.js.org parse5.js.org](https://parse5.js.org/), [html.spec.whatwg.org links](https://html.spec.whatwg.org/multipage/links.html).
- Lines 68–83. Require role metadata and inspect regular output files in the selected build. [nodejs.org fs](https://nodejs.org/api/fs.html), [nodejs.org process](https://nodejs.org/api/process.html).
- Lines 84–98. Report exact matches independently of measured loading. [developer.mozilla.org CSS_Font_Loading_API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Font_Loading_API), [developer.mozilla.org fonts](https://developer.mozilla.org/en-US/docs/Web/API/Document/fonts).
- Lines 99–104. Return a failed process status for missing required evidence. [nodejs.org process](https://nodejs.org/api/process.html).

### tests/typography.test.mjs

- Lines 1–24. Run in temporary build directories with independent source and output files. [nodejs.org test](https://nodejs.org/api/test.html), [nodejs.org child_process](https://nodejs.org/api/child_process.html), [nodejs.org fs](https://nodejs.org/api/fs.html).
- Lines 25–34. Reject unrelated text, script contents and prefixes. [www.w3.org css-syntax-3](https://www.w3.org/TR/css-syntax-3/), [parse5.js.org parse5.js.org](https://parse5.js.org/).
- Lines 35–44. Test empty and malformed brand fields and a logo-only requirement. [nodejs.org process](https://nodejs.org/api/process.html), [www.rfc-editor.org rfc8259](https://www.rfc-editor.org/rfc/rfc8259).
- Lines 45–58. Exercise font shorthand, quoted commas and escapes. [developer.mozilla.org font](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/font), [developer.mozilla.org @font-face](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@font-face), [www.w3.org css-syntax-3](https://www.w3.org/TR/css-syntax-3/).
- Lines 59–72. Cover repeated parameters and legacy requests. [developers.google.com css2](https://developers.google.com/fonts/docs/css2), [developers.google.com getting_started](https://developers.google.com/fonts/docs/getting_started).
- Lines 73–82. Reject unrelated resource relationships. [html.spec.whatwg.org links](https://html.spec.whatwg.org/multipage/links.html), [developer.mozilla.org @import](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@import).
- Lines 83–92. Exercise the local role convention and inferred warnings. [developer.mozilla.org var](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/var), [developer.mozilla.org CSS_Font_Loading_API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Font_Loading_API).

### package.json

- Lines 61–61. Run all five test files in the catalog. [docs.npmjs.com package-json](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/), [nodejs.org test](https://nodejs.org/api/test.html).
- Lines 253–262. Include the CSS parser in the distributed archive. [docs.npmjs.com package-json](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/), [docs.npmjs.com npm-pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/), [docs.npmjs.com #bundledependencies](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#bundledependencies).
- Lines 265–265. Pin the tested parser version. [github.com csstree](https://github.com/csstree/csstree), [docs.npmjs.com package-json](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).

### package-lock.json

- Lines 10–19. Mirror the bundle list. [docs.npmjs.com package-json](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/), [docs.npmjs.com package-lock-json](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/), [docs.npmjs.com npm-ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/).
- Lines 23–23. Match the direct dependency. [docs.npmjs.com package-lock-json](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/).
- Lines 87–99. Record the parser integrity and dependency edges. [github.com csstree](https://github.com/csstree/csstree), [docs.npmjs.com package-lock-json](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/).
- Lines 127–132. Bundle the resolved grammar data. [docs.npmjs.com package-lock-json](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/), [docs.npmjs.com npm-pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/), [github.com data](https://github.com/mdn/data).
- Lines 178–186. Check the source map dependency in the unpacked archive. [docs.npmjs.com package-lock-json](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/), [docs.npmjs.com npm-pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/), [github.com source-map-js](https://github.com/7rulnik/source-map-js).

### bin/check-package-closure.mjs

- Lines 91–126. Verify the archive file list byte for byte including both CLI sources. [docs.npmjs.com npm-pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/), [nodejs.org fs](https://nodejs.org/api/fs.html), [nodejs.org buffer](https://nodejs.org/api/buffer.html).
