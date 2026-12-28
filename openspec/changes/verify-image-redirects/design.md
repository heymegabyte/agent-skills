# Blog image redirects

Run in the consumer site or pass the repository root. Read raw deletions against HEAD and then first-parent history, newest first. Disabling rename detection exposes the old blob directly. Compare raw disk bytes using the repository object format. This avoids shell interpolation, per-file history reads and guesses about the parent of a merge.

This covers regular blog image paths in a full checkout with UTF-8 names. The working directory must contain the intended publication set. Filtered files and transformed images may have no byte match. Review unmapped URLs and deliberately retired resources before release. Each output is staged individually. If publication is interrupted, regenerate both files before use.

## Section research

### 15-site-generation/build-image-redirects.mjs

- Lines 1–17. Use local Git and filesystem operations with no external provider. [nodejs.org child_process](https://nodejs.org/api/child_process.html), [nodejs.org fs](https://nodejs.org/api/fs.html), [nodejs.org crypto](https://nodejs.org/api/crypto.html).
- Lines 18–22. Keep directory structure and encode each path component. [nodejs.org path](https://nodejs.org/api/path.html), [developer.mozilla.org Image_types](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types), [developer.mozilla.org encodeURIComponent](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent), [url.spec.whatwg.org url.spec.whatwg.org](https://url.spec.whatwg.org/).
- Lines 23–26. Read Git output directly in the selected repository. [nodejs.org child_process](https://nodejs.org/api/child_process.html).
- Lines 27–35. Include working tree removals and first-parent merge deletions. [git-scm.com git-diff](https://git-scm.com/docs/git-diff), [git-scm.com git-log](https://git-scm.com/docs/git-log), [git-scm.com git-diff-tree](https://git-scm.com/docs/git-diff-tree).
- Lines 36–47. Parse NUL-delimited raw records and retain the newest regular-file object. [git-scm.com diff-format](https://git-scm.com/docs/diff-format), [git-scm.com Git-Internals-Git-Objects](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects).
- Lines 48–57. Recurse through regular blog images. [nodejs.org fs](https://nodejs.org/api/fs.html), [developer.mozilla.org Image_types](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types).
- Lines 58–70. Match deterministic targets by unfiltered blob identity. [git-scm.com Git-Internals-Git-Objects](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects), [git-scm.com git-hash-object](https://git-scm.com/docs/git-hash-object), [nodejs.org crypto](https://nodejs.org/api/crypto.html), [git-scm.com gitattributes](https://git-scm.com/docs/gitattributes).
- Lines 71–82. Use the same ordered data for the Worker and public maps. [developer.mozilla.org stringify](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify), [nodejs.org fs](https://nodejs.org/api/fs.html).
- Lines 83–99. Preflight outputs and stage replacements before renaming. [nodejs.org fs](https://nodejs.org/api/fs.html).
- Lines 100–107. Require the repository root, complete history and an existing image collection. [git-scm.com git-rev-parse](https://git-scm.com/docs/git-rev-parse), [git-scm.com git-clone](https://git-scm.com/docs/git-clone).
- Lines 108–122. Preserve live names and list unmatched removals separately. [developers.google.com 301-redirects](https://developers.google.com/search/docs/crawling-indexing/301-redirects), [developer.mozilla.org 301](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/301), [nodejs.org fs](https://nodejs.org/api/fs.html).
- Lines 123–128. Propagate Git and output errors to the caller. [nodejs.org process](https://nodejs.org/api/process.html).

### 15-site-generation/build-prompts.md

- Lines 309–312. Keep canonical assets and regenerate redirects before committing. [developers.google.com google-images](https://developers.google.com/search/docs/appearance/google-images), [git-scm.com git-diff](https://git-scm.com/docs/git-diff), [git-scm.com git-log](https://git-scm.com/docs/git-log).
- Lines 313–315. Review the match set and unresolved legacy paths. [git-scm.com gitattributes](https://git-scm.com/docs/gitattributes), [developers.google.com 301-redirects](https://developers.google.com/search/docs/crawling-indexing/301-redirects), [git-scm.com Git-Internals-Git-Objects](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects).
- Lines 316–318. Check Worker routing and actual image delivery. [developers.cloudflare.com worker-script](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/), [developer.mozilla.org redirect_static](https://developer.mozilla.org/en-US/docs/Web/API/Response/redirect_static), [www.rfc-editor.org rfc9110](https://www.rfc-editor.org/rfc/rfc9110.html), [developer.mozilla.org 301](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/301), [developer.mozilla.org encodeURIComponent](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent).

### tests/image-redirects.test.mjs

- Lines 1–15. Use isolated local repositories. [nodejs.org test](https://nodejs.org/api/test.html), [nodejs.org fs](https://nodejs.org/api/fs.html), [nodejs.org child_process](https://nodejs.org/api/child_process.html).
- Lines 16–31. Create independent commits without remote access. [git-scm.com git-init](https://git-scm.com/docs/git-init), [nodejs.org child_process](https://nodejs.org/api/child_process.html).
- Lines 32–53. Separate the installed command from the site and compare both maps. [nodejs.org fs](https://nodejs.org/api/fs.html), [developer.mozilla.org stringify](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify), [nodejs.org assert](https://nodejs.org/api/assert.html).
- Lines 54–69. Check nested encoded paths before and after commit. [developer.mozilla.org encodeURIComponent](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent), [git-scm.com git-diff](https://git-scm.com/docs/git-diff).
- Lines 70–88. Check restoration, replacement and deterministic selection. [git-scm.com git-log](https://git-scm.com/docs/git-log), [git-scm.com Git-Internals-Git-Objects](https://git-scm.com/book/en/v2/Git-Internals-Git-Objects).
- Lines 89–102. List unmatched deletions and avoid unrelated files. [developer.mozilla.org Image_types](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types), [nodejs.org fs](https://nodejs.org/api/fs.html).
- Lines 103–118. Keep prior output intact on a shallow checkout. [git-scm.com git-clone](https://git-scm.com/docs/git-clone), [git-scm.com git-rev-parse](https://git-scm.com/docs/git-rev-parse).
- Lines 119–137. Test staged and merged renames against the first parent. [git-scm.com git-mv](https://git-scm.com/docs/git-mv), [git-scm.com git-merge](https://git-scm.com/docs/git-merge), [git-scm.com git-log](https://git-scm.com/docs/git-log).
- Lines 138–148. Keep an existing map when the companion destination is invalid. [nodejs.org fs](https://nodejs.org/api/fs.html), [nodejs.org assert](https://nodejs.org/api/assert.html).
