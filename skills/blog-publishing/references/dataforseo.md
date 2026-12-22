# DataForSEO v3 Keyword & SERP Intelligence (`B01–B30`)

Use a server-side adapter. Verify the configured endpoint, schema and provider receipt before accepting a brief.
Never infer provenance from a filename or a caller-supplied `isFixture: false`.

## 1. Authentication & Secret Hygiene (`B01–B03`)

- Credentials (`DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD`, or `DATAFORSEO_BASIC_AUTH_BASE64`) are loaded exclusively on the server/worker via Infisical or Worker secret bindings.
- Send HTTP Basic credentials only to the fixed HTTPS provider origin. Redact headers, secrets and request dumps from traces, errors and stored operation records.

## 2. Canonical DataForSEO v3 Endpoints & Request Shapes (`B04–B10`)

| Purpose | Endpoint Path | Location/Language Rule |
| --- | --- | --- |
| Keyword Suggestions | `/v3/dataforseo_labs/google/keyword_suggestions/live` | `keyword` string, location and language |
| Related Keywords | `/v3/dataforseo_labs/google/related_keywords/live` | `keyword` string, location and language |
| Bulk Keyword Difficulty | `/v3/dataforseo_labs/google/bulk_keyword_difficulty/live` | `keywords` array, location and language |
| Search Intent | `/v3/dataforseo_labs/google/search_intent/live` | `keywords` array and `language_code` only. Omit location (`B08`). |
| Organic Live SERP | `/v3/serp/google/organic/live/advanced` | `keyword` string, location and language |

POST a JSON array of task objects to `https://api.dataforseo.com` plus the path. For US English use `location_code: 2840` and `language_code: "en"` where applicable. Validate against each endpoint separately, rejecting unknown fields before spending credits.

## 3. Envelope Validation & Redirect Unwrapping (`B11–B15`)

- Require HTTP success, envelope and task `status_code === 20000`, all expected tasks and usable results matching the request. Record task IDs and reconcile actual cost once per operation even if validation fails.
- Use the returned organic destination URL. For a recognized Google wrapper, extract and validate the destination independently. Omit unresolved items. Breadcrumbs are display text and cannot establish an origin.

## 4. SERP Overlap Clustering: Single Article vs. Separate Page (`B16–B18`)

For comparable locale, device and time windows, divide the number of shared normalized organic destinations by ten. Deduplicate first. If either set has fewer than ten usable URLs, flag incomplete evidence for review. Apply this local heuristic only to complete sets.

- **Overlap >= 40% (`0.40`)**: Target both keywords within a **single comprehensive article** (`clusterDecision: "single_comprehensive_article"`).
- **Overlap < 40%**: Keep as **distinct articles** (`clusterDecision: "separate_articles"`) to prevent intent dilution.

## 5. Keyword Density as Diagnostic Only (`B22–B25`)

- Review primary phrase density (`0.4%–2.2%` advisory band) and lexical diversity (`uniqueTokenRatio`).
- Never enforce a fixed repetition count or require supporting words to appear less frequently than a multi-word primary phrase.
- Release only live or verified cached captures. Key by endpoint and normalized inputs, retain original retrieval time and reject stale (default TTL 14 days), future-dated or fixture data. A cache hit never resets freshness.
