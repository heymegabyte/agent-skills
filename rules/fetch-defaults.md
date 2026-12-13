---
last_reviewed: 2026-06-29
superseded_by: null
name: "fetch-defaults"
priority: 3
pack: "research"
triggers:
  - "scrape"
  - "web fetch"
  - "curl"
  - "user agent"
---

# Fetch Defaults

Set a realistic browser User-Agent on every raw fetch/curl/WebFetch call to avoid WAF blocks.

## Mandate

- Raw fetch/curl/WebFetch/Node fetch/Bun fetch/Python requests = realistic browser UA mandatory.
- Default UA strings get blocked by Cloudflare Bot Management, CF Protect, AWS WAF, Akamai, Imperva, PerimeterX.

## Canonical UA (mirror current Chrome stable — rotate ~monthly; Chrome ships every 2 weeks since Sep 2026)

- Desktop: `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36`
- iOS (mobile-only sites): `Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1` — Apple FROZE the OS token at `18_6` since iOS 26 (fingerprint defense); only `Version/` tracks the real iOS (27). Bump `Version/` on iOS majors, NEVER the `OS` token.
- Verified Chrome stable via `https://chromiumdash.appspot.com/fetch_releases?channel=Stable` (2026-10-05 → Chrome 154.0.8037.98 confirmed current; 155 imminent ~Oct 6 — single-major drift is cosmetic, report drift at ≥5 majors; 2-week stable cycle)
- **Implementation lives at `15-site-generation/_real-ua.mjs`** (exports `REAL_UA_DESKTOP`, `REAL_UA_IOS`, `REAL_HEADERS`). Every site-generation script imports from there — no inline hardcoded UAs. Update both the rule's UA line AND the constant in one commit.
- **Drift gate** — Use an approved independent scheduler every Monday at 09:17 UTC to compare the Chrome stable major with the pinned constant. At ≥5 majors of drift, prepare a deduplicated issue and open it only when authorized. Record probe failures separately. Verify the schedule and last run before claiming coverage.

## Companion headers (always pair with UA)

- `Accept: text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8`
- `Accept-Language: en-US,en;q=0.9`
- `Accept-Encoding: gzip, deflate, br`
- `Sec-Fetch-Site: none`
- `Sec-Fetch-Mode: navigate`
- `Sec-Fetch-User: ?1`
- `Sec-Fetch-Dest: document`
- `Upgrade-Insecure-Requests: 1`
- Missing `Sec-Fetch-*` triggers CF challenge.

## Custom UAs ALWAYS-rejected

- `curl/*` · `python-requests/*` · `node-fetch/*` · `Bun/*` · `Go-http-client/*` · `Java/*` · `axios/*` · `wget/*`
- Bot-named (`SiteMigration/1.0`, `MyBot/1.0`)
- "compatible;" suffix doesn't save you — CF Bot Management fingerprints the entire request signature (TLS, header order, JA3).

## Code patterns

- bash: `curl -A "$REAL_UA" -H "Accept-Language: en-US,en;q=0.9" ...`
- Node: `fetch(url, { headers: { 'User-Agent': REAL_UA, ... } })`
- Python: `requests.get(url, headers={"User-Agent": REAL_UA, ...})`
- Bun: same as Node
- Export `REAL_UA` env var in `~/.zshrc` or scripts so every place uses one source.
- Skill 15 `squarespace-full-crawl.mjs` and any new scraper MUST use `REAL_UA` — `SiteMigration/1.0` strings get blocked.

## Escalation when CF Protect still blocks (Turnstile/JS challenge)

- Interactive automation defaults to CF Browser Rendering + Stagehand, then the user's Chrome for cookie persistence — see `[[browser-automation-routing]]`. This ladder is the "still blocked after that" proxy escalation.

1. Playwright headless with `playwright.devices['Desktop Chrome']` (real browser fingerprint)
2. Chrome MCP (real Chrome instance)
3. Firecrawl (residential proxy + headless)
4. Bright Data/ScraperAPI for hard targets

- Never bypass via spoofed Cloudflare-internal headers (`CF-Connecting-IP`, `CF-IPCountry`) — evasion, not legitimate access.

## Ethics

- Respect `robots.txt`, `crawl-delay`, rate limits.
- Realistic UA serves legitimate access (research, monitoring, our own sites that block default UAs by mistake), not abuse.
- If a site explicitly blocks all bots, find another source.

## Never

- Send default tool UA to public sites.
- Rotate UA per request to evade rate limits.
- Impersonate Googlebot/Bingbot (fraud risk, blocked by reverse-DNS check).
- Spoof `X-Forwarded-For` to bypass geofence.
