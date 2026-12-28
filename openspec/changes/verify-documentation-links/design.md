# Documentation URL audit

## Operator guide

- Run `npm run --silent check:urls:json -- --offline` to inventory the local documentation. Every row is a skip. No request or reachability claim is made.
- Use `bash bin/check-doc-urls.sh --json --timeout 10` for a manual network check. The package requires a Node release with native TypeScript stripping. The wrapper uses the existing command and the uniform JSON contract.
- Exit 0 indicates a successful live check with at least one pass or a successful explicit inventory. Exit 1 indicates failures. Exit 2 indicates invalid inputs, incomplete execution or no eligible live result.
- Each link has a single deadline of 1 to 120 seconds including DNS, fallback and up to five redirects. Eight workers run at most two jobs per starting hostname. Redirects from different sites may converge on one destination.
- Only 2xx responses pass. A 405 or 501 from HEAD triggers GET and the body is discarded. Restricted responses and 429 are skips. Review skipped targets independently.
- Inventory covers the original indexes, rules, commands, agents, numbered skill modules and shell scripts under scripts, plus nested SKILL.md files. Source locations identify repeated links and distinguish redacted queries.
- The checker identifies literal HTTP links in prose and code. It cannot verify dynamic templates, page content, client-side routes or fragments. Review URLs before checking private documentation. Redaction covers userinfo and queries, not arbitrary secrets embedded in paths.

## Verification

- Confidence is 0.94 for the tested public documentation paths. A fake 404 and an empty source set each reproduced a prior false success. Tests isolate failures, cancellation and redirect policy without contacting those destinations.
- Live samples covered GitHub documentation, the RFC Editor, React, Playwright, Cloudflare, Google, MDN, Stripe, web.dev Chrome documentation, W3C, AI providers and developer guides. The other sites were inventoried offline. No workflow was dispatched.

## Section review

### bin/check-doc-urls.sh

- Lines 1–6. Preserve the command interface and forward arguments and exit status through exec. [www.gnu.org](https://www.gnu.org/software/bash/manual/html_node/Bourne-Shell-Builtins.html).

### bin/doc-url-audit.ts

- Lines 1–29. Keep discovery within this checkout and exclude dependency, generated and version-control trees. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 30–49. Exclude reserved and placeholder names on hostname boundaries. [www.iana.org](https://www.iana.org/assignments/special-use-domain-names/special-use-domain-names.xhtml).
- Lines 50–67. Reject special-use IPv4 destinations including shared, link-local and documentation blocks. [www.iana.org](https://www.iana.org/assignments/iana-ipv4-special-registry/iana-ipv4-special-registry.xhtml).
- Lines 68–85. Limit IPv6 to global unicast and exclude special ranges. [www.iana.org](https://www.iana.org/assignments/iana-ipv6-special-registry/iana-ipv6-special-registry.xhtml).
- Lines 86–104. Check schemes, ports, credentials, sensitive parameters and host policy before resolving. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).
- Lines 105–131. Balance Markdown parentheses, decode HTML ampersands and omit fragments from requests. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/).
- Lines 132–175. Preserve sorted file and line evidence while rejecting unsafe link inputs. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 176–184. Keep the transport injectable for reproducible HTTP outcomes. [nodejs.org](https://nodejs.org/api/http.html).
- Lines 185–199. Resolve both address families and cancel DNS work under the shared signal. [nodejs.org](https://nodejs.org/api/dns.html).
- Lines 200–223. Connect to a validated address with the URL hostname intact for TLS and stop after headers. [nodejs.org](https://nodejs.org/api/https.html).
- Lines 224–243. Use one cancellation signal and retain a reason for every outcome. [nodejs.org](https://nodejs.org/api/globals.html).
- Lines 244–260. Recheck every destination and the complete set of returned addresses. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).
- Lines 261–273. Try one other validated address only after transport failure. [nodejs.org](https://nodejs.org/api/net.html).
- Lines 274–279. Use GET after an unsupported HEAD response. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 280–288. Resolve relative redirects and reject loops, missing destinations and downgrades. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc3986.html).
- Lines 289–295. Treat access restrictions and rate limits as skips while retaining broken links as failures. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc6585.html).
- Lines 296–311. Bound the entire operation and clear the timer on completion. [nodejs.org](https://nodejs.org/api/timers.html).
- Lines 312–320. Remove credentials and query values from output. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 321–348. Distribute work across starting hosts while tracking concurrent jobs separately. [nodejs.org](https://nodejs.org/api/net.html).
- Lines 349–365. Assemble deterministic reports and prevent empty or entirely skipped live checks from succeeding. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259.html).
- Lines 366–385. Parse both documented timeout forms and reject unknown flags. [nodejs.org](https://nodejs.org/api/util.html).
- Lines 386–399. Resolve revision metadata without shell evaluation. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 400–418. Preserve the JSON envelope and propagate scan failures to callers. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc8259.html).

### tests/doc-url-audit.test.ts

- Lines 1–26. Inject test transports and isolate network-independent cases. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 27–39. Preserve query delimiters, escapes and balanced path parentheses. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc3986.html).
- Lines 40–51. Check nested skills, source locations and symlink rejection. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 52–100. Reject ambiguous, mixed and private address targets before network contact. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).
- Lines 101–133. Test redirects against the original deadline across host changes. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 134–163. Exercise positive responses, unsupported methods and permanent failures. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 164–184. Reject empty live results and suppress sensitive diagnostics. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
- Lines 185–207. Check concurrent scheduling and stalled resolution. [nodejs.org](https://nodejs.org/api/globals.html).
- Lines 208–224. Invoke the real shell entry point without network traffic. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 225–231. Distinguish prose punctuation from URL characters. [spec.commonmark.org](https://spec.commonmark.org/0.31.2/).
- Lines 232–242. Limit agent aliases to regular siblings. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 243–259. Verify progress and concurrency for a single initial hostname. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 260–276. Exercise connection fallback under a single deadline. [nodejs.org](https://nodejs.org/api/net.html).
- Lines 277–287. Assert a strict five-hop ceiling. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110.html).
- Lines 288–298. Verify live and inventory reports suppress credentials and query values. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).

### docs/ARCHITECTURE.md

- Lines 485–488. Regenerate the [filesystem inventory](https://nodejs.org/api/fs.html) to count 224 top-level tools.
- Lines 576–578. Verify the generated [Markdown link](https://spec.commonmark.org/0.31.2/) for the new checker resolves to the checked-in implementation.

### 12-media-orchestration/build-breaking-rules.md

- Lines 90–96. A live 404 on the WAI media directory led to the [audio and video accessibility guide](https://www.w3.org/WAI/media/av/). Recheck the [player](https://developers.cloudflare.com/stream/viewing-videos/using-the-stream-player/), [video metadata](https://developers.google.com/search/docs/appearance/structured-data/video) and [motion controls](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html).
