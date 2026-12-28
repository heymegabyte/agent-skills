# Optional renderer evidence

- The former loader accepted directory indexes for named files and loaded the site module before invalid citation refusal. Five tests failed on the original adapter.
- Only a render request selects a workspace tree. An existing built site entry commits the request to that tree. Missing or unusable companions must surface their original cause.
- The workspace remains trusted. Synchronous rendering requires a Node-compatible module graph. The fixture covers erasable TypeScript and the installed blog package was checked using its built modules.
- The retired command still returns 78 in the existing refusal suite. The [Deno simulation](https://docs.deno.com/runtime/reference/cli/publish/) included the adapter without its earlier dynamic import warning. No external publication occurred.

## Section research

### bin/estate-blog-publish.ts

- Lines 868–869. Keep the rendering contract separate from the disabled command. [TypeScript](https://nodejs.org/docs/latest-v24.x/api/typescript.html).
- Lines 870–873. Resolve the renderer relative to the workspace package and select the tree once. [Module resolution](https://nodejs.org/api/module.html#modulecreaterequirefilename).
- Lines 874–882. Give each synchronous entry explicit extensions and fixed relative specifiers. [Node loaders](https://nodejs.org/api/modules.html).
- Lines 883–889. Require an actual file before Node can attempt directory resolution. [File status](https://nodejs.org/api/fs.html#statsisfile).
- Lines 890–892. Retain nested initialization and missing-file errors when adding entry context. [Causes](https://nodejs.org/api/errors.html#errorcause).
- Lines 893–896. Check the escaping function at runtime because a type assertion cannot establish its presence. [Type assertions](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#type-assertions).
- Lines 897–907. Keep CMS and markdown evaluation behind separate property reads. [Getters](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/get).
- Lines 908–917. Keep media and related-post helpers lazy so bibliography rendering works independently. [Getters](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/get).
- Lines 918–923. Preserve synchronous schema generation and rendering for article metadata. [ES modules](https://nodejs.org/api/modules.html#loading-ecmascript-modules-using-require).
- Lines 924–943. Retain site component signatures and the escaped-text boundary. [Type assertions](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#type-assertions).
- Lines 944–948. Load widgets only on demand and retain Node module caching. [Caching](https://nodejs.org/api/modules.html#caching).
- Lines 949–952. Reject invalid citation URLs before optional code runs. [URLs](https://nodejs.org/api/url.html).
- Lines 953–961. Preserve escaped citation text and link destinations. [Links](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a).
- Lines 962–971. Keep provenance and backlinks associated with each citation. [Fragment links](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a).
- Lines 972–978. Preserve the titled section and ordered list. [Content structure](https://www.w3.org/WAI/tutorials/page-structure/content/).

### tests/blog-renderer-loading.test.mjs

- Lines 1–7. Exercise the public render functions in the Node test runner. [Tests](https://nodejs.org/api/test.html).
- Lines 8–16. Restore the workspace variable and remove the unique fixture after each case. [Test cleanup](https://nodejs.org/api/test.html).
- Lines 17–25. Build isolated source and distribution directories and detect unexpected module evaluation. [Paths](https://nodejs.org/api/path.html#pathjoinpaths).
- Lines 26–35. Assert the URL refusal and absence of renderer side effects. [Assertions](https://nodejs.org/api/assert.html).
- Lines 36–43. Exercise the index fallback of a directory named like an entry file. [Directories](https://nodejs.org/api/modules.html#folders-as-modules).
- Lines 44–55. Verify missing built companions report ENOENT without evaluating source. [System errors](https://nodejs.org/api/errors.html).
- Lines 56–68. Verify an initialization failure keeps its original cause. [Error chaining](https://nodejs.org/api/errors.html#errorcause).
- Lines 69–90. Exercise a TypeScript-only site renderer in a workspace path containing spaces and a hash. [Type stripping](https://nodejs.org/docs/latest-v24.x/api/typescript.html).
- Lines 91–95. Reject an unusable escaping helper before mapping even an empty list. [Throws](https://nodejs.org/api/assert.html).
