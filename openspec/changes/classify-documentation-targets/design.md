# Check ambiguous documentation failures

A first pass over 290 selected public references returned 264 successes, nine skips and 17 failures.
After correcting the Perplexity link and confirming HEAD 404 with GET, 15 of those 17 passed.
The [FTC reviews guidance](https://www.ftc.gov/business-guidance/resources/consumer-reviews-testimonials-rule-questions-answers) and [COPPA FAQ](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions)
loaded through web research but returned 404 from both the local checker and curl.
Keep the published references and report the local failures. Reachability alone cannot verify content.

The example exclusions are specific to this repository. A second request costs time on genuine
404s, so it uses the same deadline and checks every destination again. Confidence is high
for the recorded cases. The offline inventory includes 765 targets and makes no live claims.

## Section review

### bin/doc-url-audit.ts

- Lines 30–51. Separate reserved hosts from additional project examples. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc2606.html).
- Lines 88–107. Match the sample DOI path on its parsed hostname only. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 227–249. Retain the HEAD diagnostic separately from the final response. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 280–284. Recheck the destination on the GET path before connecting. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).
- Lines 354–376. Apply URL policy to offline reports without DNS. [nodejs.org](https://nodejs.org/api/url.html).

### tests/doc-url-audit.test.ts

- Lines 299–319. Test bounded confirmation across success, restriction and failure. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 320–346. Verify zero DNS requests for examples and a positive DOI control. [nodejs.org](https://nodejs.org/api/test.html).

### 09-brand-and-content-system/ai-search-geo.md

- Lines 13–13. Distinguish search crawling from user-requested retrieval and document the robots exclusion limitation. [docs.perplexity.ai](https://docs.perplexity.ai/docs/resources/perplexity-crawlers).
