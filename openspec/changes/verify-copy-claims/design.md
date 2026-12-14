# Separate copy checks from source review

Use the route lists in the repository's copy-writing and citations rules. Scan static prose for restricted phrases across surfaces.
Check quantitative patterns on long-form routes. The shared parser comes from verify-site-citations. Run both commands on the same build to check reference integrity as well as marker proximity.

## Section research

### 15-site-generation/validate-banned-slop.mjs

- Lines 1–10. Identify static review limits and reuse the shared HTML reader. [developers.google.com google](https://developers.google.com/search/docs/fundamentals/creating-helpful-content), [www.w3.org read](https://www.w3.org/WAI/tips/writing/).
- Lines 11–19. Keep the project's explicit promotional filler list separate from conditional wording. [www.w3.org read](https://www.w3.org/WAI/tips/writing/), [developers.google.com google](https://developers.google.com/search/docs/fundamentals/creating-helpful-content).
- Lines 20–25. Recognize policy-defined unsourced authority phrases independently of prices and counts. [www.ftc.gov claims](https://www.ftc.gov/business-guidance/resources/advertising-faqs-guide-small-business), [developers.google.com google](https://developers.google.com/search/docs/fundamentals/creating-helpful-content).
- Lines 26–37. Treat context-sensitive verbs as review candidates and recognize full words at Unicode boundaries. [developer.mozilla.org regex](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape), [developer.mozilla.org places](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Word_boundary_assertion).
- Lines 38–43. Normalize static index routes and language prefixes before applying long-form policy. [developers.cloudflare.com cf](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/), [nodejs.org route](https://nodejs.org/api/path.html), [www.rfc-editor.org lang](https://www.rfc-editor.org/rfc/rfc5646.html).
- Lines 44–45. Recognize quantities including decimals, grouping, money, ratios and time claims. [developer.mozilla.org matches](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/matchAll), [developer.mozilla.org regex](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape).
- Lines 46–51. Use readable text blocks and normalize typographic hyphens. [parse5.js.org dom](https://parse5.js.org/functions/parse5.parse.html), [developer.mozilla.org tokens](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace).
- Lines 52–58. Deduplicate repeated phrases within each block and separate warnings. [developer.mozilla.org set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set), [developer.mozilla.org matches](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/matchAll).
- Lines 59–64. Require nearby inline evidence or a uniquely resolved marker for long-form claims. [owl.purdue.edu apa](https://owl.purdue.edu/owl/research_and_citation/apa_style/apa_formatting_and_style_guide/in_text_citations_the_basics.html), [developer.mozilla.org id](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/id), [html.spec.whatwg.org fragment](https://html.spec.whatwg.org/multipage/browsing-the-web.html#finding-a-fragment).
- Lines 65–70. Flag the quantity with its page when no local marker appears within the project distance. [www.ftc.gov claims](https://www.ftc.gov/business-guidance/resources/advertising-faqs-guide-small-business), [developer.mozilla.org matches](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/matchAll).
- Lines 71–79. Select regular build files and reject empty inventories. [nodejs.org fs](https://nodejs.org/api/fs.html), [nodejs.org route](https://nodejs.org/api/path.html).
- Lines 80–88. Limit repetitive output and report failure counts. [nodejs.org proc](https://nodejs.org/api/process.html).
- Lines 89–94. Keep a nonzero process status on errors. [nodejs.org proc](https://nodejs.org/api/process.html).

### tests/copy-claims.test.mjs

- Lines 1–9. Use the real executable path in source and package. [nodejs.org node](https://nodejs.org/api/test.html), [nodejs.org test](https://nodejs.org/api/assert.html).
- Lines 10–29. Create temporary dist layouts and verify exit status without a network. [nodejs.org child](https://nodejs.org/api/child_process.html), [nodejs.org fs](https://nodejs.org/api/fs.html).
- Lines 30–39. Keep marketing checks while exempting inline percentages on pricing surfaces. [developers.google.com google](https://developers.google.com/search/docs/fundamentals/creating-helpful-content), [www.ftc.gov claims](https://www.ftc.gov/business-guidance/resources/advertising-faqs-guide-small-business).
- Lines 40–49. Cover static aliases, multilingual pages and thousands separators. [developers.cloudflare.com cf](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/), [www.rfc-editor.org lang](https://www.rfc-editor.org/rfc/rfc5646.html).
- Lines 50–59. Reject unrelated paragraphs and unbound superscripts. [html.spec.whatwg.org fragment](https://html.spec.whatwg.org/multipage/browsing-the-web.html#finding-a-fragment), [owl.purdue.edu apa](https://owl.purdue.edu/owl/research_and_citation/apa_style/apa_formatting_and_style_guide/in_text_citations_the_basics.html).
- Lines 60–70. Accept local markers and author-date text within the policy distance. [owl.purdue.edu authors](https://owl.purdue.edu/owl/research_and_citation/apa_style/apa_formatting_and_style_guide/in_text_citations_author_authors.html), [developer.mozilla.org link](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a).
- Lines 71–81. Ignore hidden prose and bibliography titles while matching visible markup. [parse5.js.org dom](https://parse5.js.org/functions/parse5.parse.html), [developer.mozilla.org inert](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/template), [html.spec.whatwg.org hidden](https://html.spec.whatwg.org/multipage/interaction.html#the-hidden-attribute).
- Lines 82–89. Skip directory symlink cycles and reject empty builds. [nodejs.org fs](https://nodejs.org/api/fs.html).
- Lines 90–97. Preserve human review for literal UI verbs. [www.w3.org read](https://www.w3.org/WAI/tips/writing/).
- Lines 98–103. Assert complete numeric matches and typographic variants. [developer.mozilla.org matches](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/matchAll).

## Limits

Marketing claims still require substantiation. Human review must verify the linked source, evaluate literal uses of conditional terms and check localized route names beyond the configured path prefixes.
The proximity rule and word lists are local editorial policy. The linked sources describe language, accessibility, HTML and measurement mechanics.
