---
name: "Internationalization"
version: "2.1.0"
updated: "2026-12-14"
description: "Build reviewed locale routes with reciprocal hreflang, local language names, script direction, structured data and browser checks."
---

# Internationalization

## Select and review the languages

Consult `rules/i18n-by-demographics.md` for local service eligibility, staff confirmation and manual opt-in. Record the geography, source year, population denominator and language group. The US ACS B16001 universe starts at age five. Confirm which language and script the audience uses.

- Inventory visible text, page titles, descriptions, alt text, labels, validation, empty states and transaction messages by stable key.
- Keep identifiers and code stable. Review names, localized slugs, links and contact formats with the owner. Preserve placeholders and translate complete messages with plural forms.
- Treat generated translations as drafts. Require a fluent reviewer and appropriate review of legal or payment language. Missing required keys block publication.
- Use `Intl.NumberFormat` with the actual transaction currency and `Intl.DateTimeFormat` with the intended time zone. Formatting a value never converts currencies.

## Build one complete group per page

The example assumes three approved versions of a help page. Feed it the full required set from the release manifest. Pass the manifest’s required tags separately so a missing edition stops the build. The slug contract accepts one unescaped segment of letters, marks, digits and hyphens.

```js
export const editions = [
  { lang: 'en', dir: 'ltr', label: 'English', slug: 'help', title: 'Help', reviewed: true },
  { lang: 'es', dir: 'ltr', label: 'Español', slug: 'ayuda', title: 'Ayuda', reviewed: true },
  { lang: 'ar', dir: 'rtl', label: 'العربية', slug: 'مساعدة', title: 'مساعدة', reviewed: true },
];

export function pages(items, fallback, required) {
  const seen = new Set();
  const routes = items.map(item => {
    const { title, dir, slug, label } = item;
    if (typeof item.lang !== 'string') throw Error('Missing language');
    const [lang] = Intl.getCanonicalLocales(item.lang);
    if (!lang || seen.has(lang)) throw Error('Missing or duplicate language');
    seen.add(lang);
    if (item.reviewed !== true || !['ltr', 'rtl'].includes(dir) ||
        ![title, label, slug].every(x => typeof x === 'string' && x.trim()) ||
        !/^[\p{L}\p{N}][\p{L}\p{M}\p{N}-]*$/u.test(slug)) {
      throw Error('Incomplete edition: ' + lang);
    }
    const canonical = 'https://example.org/' + lang + '/' + encodeURIComponent(slug.normalize('NFC'));
    const schema = { '@context': 'https://schema.org', '@type': 'WebPage',
      name: title, inLanguage: lang, url: canonical };
    return { lang, dir, label, title, canonical, schema };
  });
  if (!Array.isArray(required) || !required.length ||
      required.some(tag => !seen.has(tag)) || new Set(required).size !== seen.size) {
    throw Error('Edition set differs from manifest');
  }
  const base = routes.find(x => x.lang === fallback);
  if (!base) throw Error('Missing fallback');
  const alternates = routes.map(x => [x.lang, x.canonical]);
  alternates.push(['x-default', base.canonical]);
  return routes.map(route => ({ ...route, alternates }));
}
```

## Publish and serve

- Use the configured public origin and a canonical fallback tag. Confirm each tag is supported for the target search engine. Locale parsing alone cannot determine that.
- Emit a self-canonical URL and one alternate link per pair on every equivalent page, including itself. Use the English equivalent for the example’s `x-default`. Keep the full path for deep links.
- Use the route’s `lang` and `dir` on the HTML element. Determine direction from the reviewed script. Use CSS logical properties and isolate mixed-direction user text with `bdi`.
- Pass the matching schema object to the shared JSON-LD serializer. Keep visible text, metadata and structured data in the same language.
- Build the language navigation from real links with local names, `lang`, `hreflang` and `aria-current="page"` on the active link. Use the shared navigation component, with no flags or custom listbox behavior.
- Let an explicit path win over saved preferences. Offer a suggestion at the entry page. Map legacy language queries to a known equivalent route and return a real 404 for unknown pages.

## Release consistency

Bundle reviewed messages with the release or use one immutable KV bundle per revision and locale. Validate the full bundle before rendering. KV updates and cached misses can propagate at different times.

Pin routes and messages to one revision. Keep the previous complete release until verification finishes. If a bundle is missing, recover the whole prior release or return a temporary failure. Avoid mixing languages or releasing untranslated keys.

## Verify the rendered page

Run this Playwright check with a reviewed expected title and URL from an independent fixture. “Ayuda” is entirely ASCII. A punctuation check would also accept “Help!”.

```js
export async function checkEdition(page, { url, lang, dir, title }) {
  const res = await page.goto(url);
  if (res?.status() !== 200 || page.url() !== url) throw Error('Unexpected route');
  const root = page.locator('html');
  if (await root.getAttribute('lang') !== lang || await root.getAttribute('dir') !== dir) {
    throw Error('Unexpected language or direction');
  }
  await page.getByRole('heading', { level: 1, name: title, exact: true })
    .waitFor({ state: 'visible', timeout: 3000 });
  if (await page.locator('link[rel="canonical"]').getAttribute('href') !== url) {
    throw Error('Unexpected canonical');
  }
}
```

Follow each language link by keyboard and verify the equivalent route. Compare alternate sets in both directions and test missing bundles, stale preferences, right-to-left focus order and text expansion.
