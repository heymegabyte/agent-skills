# Cloudflare result accounting

## Decision

Whole-phase replacement removes omitted rules. Read each phase first, add only missing rules and leave conflicts for review. Read inventory before writes. Use per-setting API responses to distinguish confirmed outcomes from pending or rejected operations.

The report describes API evidence at the time of each response. It cannot certify effective edge behavior or plan eligibility. A large run may span multiple quota windows. A caller with a short deadline should select smaller batches.

## Section research

### bin/cloudflare-free-tier-hardener.ts

- Lines 1–13. Distinguish local preview, selected zones and API-only results. [Node.js](https://nodejs.org/api/util.html).
- Lines 14–45. Load local configuration and prefer the scoped API method when available. [Cloudflare](https://developers.cloudflare.com/fundamentals/api/how-to/make-api-calls/).
- Lines 46–82. Treat the five custom rules as requested policy. Plan capacity and actual effect require independent verification. [Cloudflare](https://developers.cloudflare.com/waf/custom-rules/).
- Lines 83–98. Preserve the existing rate limit parameters and check them in the returned rule. [Cloudflare](https://developers.cloudflare.com/waf/rate-limiting-rules/).
- Lines 99–119. Derive the manifest header count from the declared transform. [Cloudflare](https://developers.cloudflare.com/rules/transform/response-header-modification/).
- Lines 120–144. Keep the bypass and asset rules distinct. A matching count alone cannot establish either definition. [Cloudflare](https://developers.cloudflare.com/cache/how-to/cache-rules/settings/).
- Lines 145–157. Compare the declared compression alternatives in order. [Cloudflare](https://developers.cloudflare.com/rules/compression-rules/settings/).
- Lines 158–180. Keep configuration parameters and the host-specific exception separate. [Cloudflare](https://developers.cloudflare.com/rules/configuration-rules/settings/).
- Lines 181–207. Retain the exported builder for existing callers. The CLI reconciles individual rules directly. [Cloudflare](https://developers.cloudflare.com/ruleset-engine/rulesets-api/add-rule/).
- Lines 208–227. Existing custom SSL controls remain in their original phase. Overwriting from a filtered list could discard other settings. [Cloudflare](https://developers.cloudflare.com/ruleset-engine/rulesets-api/update/).
- Lines 228–254. Use individual setting updates with typed values because Cloudflare has deprecated batch settings. [Cloudflare](https://developers.cloudflare.com/fundamentals/api/reference/deprecations/).
- Lines 255–267. Check expected nested values without requiring the provider to omit additional response metadata. [Cloudflare](https://developers.cloudflare.com/api/resources/zones/subresources/settings/methods/get/).
- Lines 268–285. Limit the local rolling request window and leave capacity for shared use. Other processes can consume the same allowance. [Cloudflare](https://developers.cloudflare.com/fundamentals/api/reference/limits/).
- Lines 286–301. Require both HTTP and provider success. Accept missing phases only on a structured 404 response. [Cloudflare](https://developers.cloudflare.com/ruleset-engine/rulesets-api/view/).
- Lines 302–321. Check response page numbers, totals and unique resource IDs before performing any write. [Cloudflare](https://developers.cloudflare.com/api/resources/zones/methods/list/).
- Lines 322–334. Reject truncation and inconsistent counts. Pagination is shared with the gateway inventory. [Cloudflare](https://developers.cloudflare.com/api/resources/ai_gateway/methods/list/).
- Lines 335–348. Treat absent results, mismatched fields and transport failures as unconfirmed. [Cloudflare](https://developers.cloudflare.com/api/resources/zones/subresources/settings/methods/edit/).
- Lines 349–356. Create a missing zone entry point with a zone ruleset. [Cloudflare](https://developers.cloudflare.com/ruleset-engine/rulesets-api/create/).
- Lines 357–366. Skip matching rules and flag conflicting definitions. Never replace the whole phase. [Cloudflare](https://developers.cloudflare.com/ruleset-engine/rulesets-api/update/).
- Lines 367–374. Require evidence from the ruleset returned by each addition. [Cloudflare](https://developers.cloudflare.com/ruleset-engine/rulesets-api/add-rule/).
- Lines 375–387. Attribute partial failures to each zone and operation. [Cloudflare](https://developers.cloudflare.com/fundamentals/api/how-to/make-api-calls/).
- Lines 388–394. Update individual settings and compare both identity and value. [Cloudflare](https://developers.cloudflare.com/api/resources/zones/subresources/settings/methods/edit/).
- Lines 395–396. Check the separate speed and tiered-cache responses. [Cloudflare](https://developers.cloudflare.com/api/resources/cache/subresources/smart_tiered_cache/methods/edit/).
- Lines 397–397. Require the requested bot configuration in the response. [Cloudflare](https://developers.cloudflare.com/api/resources/bot_management/methods/update/).
- Lines 398–398. Count the zone control only when its returned enabled flag agrees. [Cloudflare](https://developers.cloudflare.com/api/resources/leaked_credential_checks/methods/create/).
- Lines 399–401. Verify page reporting options alongside enablement. [Cloudflare](https://developers.cloudflare.com/api/resources/page_shield/methods/update/).
- Lines 402–402. Keep pending DNSSEC status separate from active status. [Cloudflare](https://developers.cloudflare.com/api/resources/dns/subresources/dnssec/methods/edit/).
- Lines 403–403. Confirm normalization type and scope. [Cloudflare](https://developers.cloudflare.com/api/resources/url_normalization/methods/update/).
- Lines 404–413. Count a phase only when the response includes each requested rule. [Cloudflare](https://developers.cloudflare.com/ruleset-engine/rulesets-api/add-rule/).
- Lines 414–426. Reject unknown switches and keep previews offline. [Node.js](https://nodejs.org/api/util.html).
- Lines 427–437. Resolve names against unique active zones before writes. [Cloudflare](https://developers.cloudflare.com/api/resources/zones/methods/list/).
- Lines 438–445. Omit account operations when the caller selects zones. Bound concurrent zones. [Cloudflare](https://developers.cloudflare.com/api/resources/ai_gateway/methods/list/).
- Lines 446–452. Check gateway identity and applied retry and reporting values. [Cloudflare](https://developers.cloudflare.com/api/resources/ai_gateway/methods/update/).
- Lines 453–473. Aggregate independent confirmations and exclude incomplete zones from success totals. [Cloudflare](https://developers.cloudflare.com/fundamentals/api/how-to/make-api-calls/).
- Lines 474–484. Maintain separate local report destinations and signal persistence failures. [Node.js](https://nodejs.org/api/fs.html).
- Lines 485–490. Use the module entry point flag even when the file path needs URL encoding. [Node.js](https://nodejs.org/api/esm.html).

### tests/cloudflare-zone-results.test.mjs

- Lines 1–16. Use disposable script and report paths. A reduced request budget exercises pacing. [Node.js](https://nodejs.org/api/fs.html).
- Lines 17–28. Install a local fetch replacement and a deterministic clock for the pacing case. [Node.js](https://nodejs.org/api/globals.html).
- Lines 29–41. Model multiple pages, duplicate IDs, discovery failures and quota responses. [Cloudflare](https://developers.cloudflare.com/api/resources/zones/methods/list/).
- Lines 42–46. Exercise full and incomplete account responses. [Cloudflare](https://developers.cloudflare.com/api/resources/ai_gateway/methods/update/).
- Lines 47–68. Model missing, denied, already configured and conflicting phase entry points. [Cloudflare](https://developers.cloudflare.com/ruleset-engine/rulesets-api/view/).
- Lines 69–81. Return phase additions, incomplete states, transport failures and contradictory HTTP success. [Cloudflare](https://developers.cloudflare.com/ruleset-engine/rulesets-api/add-rule/).
- Lines 82–92. Check subprocess termination and read its operation journal. [Node.js](https://nodejs.org/api/child_process.html).
- Lines 93–100. Require zero requests for previews and invalid options. [Node.js](https://nodejs.org/api/util.html).
- Lines 101–108. Reject incomplete inventory before mutation. [Cloudflare](https://developers.cloudflare.com/api/resources/zones/methods/list/).
- Lines 109–119. Reach the fourth page without account writes or phase replacement. [Cloudflare](https://developers.cloudflare.com/ruleset-engine/rulesets-api/update/).
- Lines 120–129. Verify failure visibility across independent response types. [Node.js](https://nodejs.org/api/test.html).
- Lines 130–139. Separate successful creation from an unconfirmed gateway update. [Cloudflare](https://developers.cloudflare.com/ruleset-engine/rulesets-api/create/).
- Lines 140–146. Verify that no further request follows throttling. [Cloudflare](https://developers.cloudflare.com/fundamentals/api/reference/limits/).
- Lines 147–156. Confirm repeat runs avoid rule writes and preserve conflicting controls. [Cloudflare](https://developers.cloudflare.com/ruleset-engine/rulesets-api/add-rule/).
- Lines 157–162. Check entry point execution under a space-containing path. [Node.js](https://nodejs.org/api/esm.html).
- Lines 163–169. Check rolling-window timing using an accelerated local clock. [Cloudflare](https://developers.cloudflare.com/fundamentals/api/reference/limits/).
