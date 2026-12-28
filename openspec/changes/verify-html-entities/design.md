# Inspect decoded content

A raw search treated valid output encoding as visible prose and skipped direct exports. Parse HTML once and test remaining references using the HTML attribute grammar. Walk Babel nodes to distinguish JSX text, authored data, interpolated strings and comments without executing source.

The scan covers HTML below the supplied directory and authored script files under src. It excludes generated script bundles outside src, example blocks, tagged templates and declarations. Literal matches in data need contextual review. Confirm dynamic text separately. Positions refer to parsed nodes and may shift after escapes.

## Section research

### 15-site-generation/validate-html-entities.mjs

- Lines 1–10. Parse in place and distinguish server output from hydrated text. [babeljs.io babel-parser](https://babeljs.io/docs/babel-parser), [parse5.js.org parse5.parse](https://parse5.js.org/functions/parse5.parse.html), [react.dev hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot).
- Lines 11–15. Check visible alternatives and control labels while retaining examples. [www.w3.org decision-tree](https://www.w3.org/WAI/tutorials/images/decision-tree/), [www.w3.org names-and-descriptions](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/), [developer.mozilla.org aria-description](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-description), [developer.mozilla.org placeholder](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/placeholder), [developer.mozilla.org title](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/title), [developer.mozilla.org code](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/code), [developer.mozilla.org pre](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/pre).
- Lines 16–28. Use the attribute parser to check complete references after one decoding step. [html.spec.whatwg.org named-characters](https://html.spec.whatwg.org/multipage/named-characters.html), [html.spec.whatwg.org parsing#character-reference-state](https://html.spec.whatwg.org/multipage/parsing.html#character-reference-state), [parse5.js.org parse5.parseFragment](https://parse5.js.org/functions/parse5.parseFragment.html).
- Lines 29–42. Track source locations and inspect text and attributes across the document. [parse5.js.org parse5.ParserOptions](https://parse5.js.org/interfaces/parse5.ParserOptions.html), [developer.mozilla.org textContent](https://developer.mozilla.org/en-US/docs/Web/API/Node/textContent), [parse5.js.org parse5.parse](https://parse5.js.org/functions/parse5.parse.html).
- Lines 43–48. Select TypeScript and JSX parser modes by source extension. [babeljs.io babel-parser](https://babeljs.io/docs/babel-parser), [www.typescriptlang.org jsx](https://www.typescriptlang.org/docs/handbook/jsx.html).
- Lines 49–58. Inspect JSX text and cooked values, excluding import names and tagged syntax. [babeljs.io babel-types](https://babeljs.io/docs/babel-types), [react.dev javascript-in-jsx-with-curly-braces](https://react.dev/learn/javascript-in-jsx-with-curly-braces), [developer.mozilla.org Template_literals](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals).
- Lines 59–67. Traverse nested expression and template nodes. [babeljs.io babel-types](https://babeljs.io/docs/babel-types), [tc39.es ecmascript-language-lexical-grammar](https://tc39.es/ecma262/multipage/ecmascript-language-lexical-grammar.html).
- Lines 68–75. Find nested HTML and source files and reject an empty scan. [nodejs.org path](https://nodejs.org/api/path.html), [nodejs.org fs](https://nodejs.org/api/fs.html).
- Lines 76–85. Identify the failing file for parse errors. [nodejs.org fs](https://nodejs.org/api/fs.html), [nodejs.org process](https://nodejs.org/api/process.html).
- Lines 86–100. Bound diagnostics and retain a failed process status. [nodejs.org process](https://nodejs.org/api/process.html).

### tests/html-entities.test.mjs

- Lines 1–21. Use independent source directories and skip linked descendants. [nodejs.org test](https://nodejs.org/api/test.html), [nodejs.org child_process](https://nodejs.org/api/child_process.html), [nodejs.org fs](https://nodejs.org/api/fs.html).
- Lines 22–30. Allow correctly encoded alternatives, examples and scripts. [html.spec.whatwg.org named-characters](https://html.spec.whatwg.org/multipage/named-characters.html), [developer.mozilla.org code](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/code), [www.w3.org decision-tree](https://www.w3.org/WAI/tutorials/images/decision-tree/).
- Lines 31–42. Check direct exports and three forms of literal references. [html.spec.whatwg.org parsing#character-reference-state](https://html.spec.whatwg.org/multipage/parsing.html#character-reference-state), [www.w3.org names-and-descriptions](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/).
- Lines 43–52. Verify typed JSX data and exempt examples. [react.dev javascript-in-jsx-with-curly-braces](https://react.dev/learn/javascript-in-jsx-with-curly-braces), [www.typescriptlang.org jsx](https://www.typescriptlang.org/docs/handbook/jsx.html), [developer.mozilla.org pre](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/pre).
- Lines 53–63. Catch cooked escapes, template fragments and expression strings. [developer.mozilla.org Template_literals](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals), [babeljs.io babel-types](https://babeljs.io/docs/babel-types), [tc39.es ecmascript-language-lexical-grammar](https://tc39.es/ecma262/multipage/ecmascript-language-lexical-grammar.html).
- Lines 64–68. Reject empty or malformed input. [babeljs.io babel-parser](https://babeljs.io/docs/babel-parser), [nodejs.org process](https://nodejs.org/api/process.html).
- Lines 69–77. Find nested exports alongside public assets without flagging unknown names. [html.spec.whatwg.org named-characters](https://html.spec.whatwg.org/multipage/named-characters.html), [nodejs.org fs](https://nodejs.org/api/fs.html).

### tests/html-entities.browser.mjs

- Lines 1–10. Resolve Playwright from the consumer fixture. [nodejs.org module](https://nodejs.org/api/module.html), [nodejs.org packages](https://nodejs.org/api/packages.html), [nodejs.org test](https://nodejs.org/api/test.html).
- Lines 11–20. Use a disposable browser and local build directory. [playwright.dev browsers](https://playwright.dev/docs/browsers), [nodejs.org fs](https://nodejs.org/api/fs.html), [nodejs.org url](https://nodejs.org/api/url.html).
- Lines 21–30. Compare visible text and button names in Chromium. [playwright.dev class-page](https://playwright.dev/docs/api/class-page), [playwright.dev locators](https://playwright.dev/docs/locators), [www.w3.org names-and-descriptions](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/).
- Lines 31–35. Compare the offline exit status against each rendered expectation. [nodejs.org child_process](https://nodejs.org/api/child_process.html), [nodejs.org assert](https://nodejs.org/api/assert.html).

### package.json

- Lines 61–61. Register all six regression suites in catalog checks. [docs.npmjs.com package-json](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/), [nodejs.org test](https://nodejs.org/api/test.html).

### bin/check-package-closure.mjs

- Lines 91–127. Check both CLI files with the rest of the packaged validation list by byte equality. [docs.npmjs.com npm-pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/), [nodejs.org buffer](https://nodejs.org/api/buffer.html), [nodejs.org fs](https://nodejs.org/api/fs.html).
