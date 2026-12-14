#!/usr/bin/env node
/**
 * node validate-page-set-completeness.mjs [--dir ./] [--deployed-url https://site.example]
 * Check (distinct retained paths + standard floor + jewel floor) per language.
 * Read _url_inventory.json, optional _org_type.json, _research.json and _locales.json.
 * Require concrete canonical_floor_routes in _page_set_gap.json and routes from
 * _jewels.json when supplied. Placeholders represent the remaining numeric slots.
 * Inspect regular dist HTML files and a URL sitemap, or just the deployed sitemap
 * and retired URLs. A declaration does not prove page content or availability.
 * Write _route_inventory_gap.json. Exit 0 on pass, 1 on gaps, 2 on invalid input.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { SaxesParser } from 'saxes';
import { REAL_HEADERS } from './_real-ua.mjs';

const ORG_FLOORS = {
  nonprofit: { standard: 14, jewels: 10 },
  saas: { standard: 10, jewels: 8 },
  local: { standard: 12, jewels: 8 },
  portfolio: { standard: 5, jewels: 6 },
  church: { standard: 10, jewels: 6 },
  gov: { standard: 12, jewels: 5 },
  edu: { standard: 12, jewels: 6 },
  healthcare: { standard: 12, jewels: 6 },
  legal: { standard: 10, jewels: 6 },
};

const CRUFT_RE =
  /\/home$|\/test-?page$|\/new-page-\d+$|\/-1$|\/-2$|\/page-\d+$|\/blog-[12]$|.+-(copy|backup|old|draft|test|tmp)(-\d+)?$|\/[a-f0-9]{20,}$|\/blog\/\d{4}\/\d{1,2}\/\d{1,2}\/[a-f0-9]{20,}$/;

const label = '[validate-page-set-completeness]';
const aliases = new Map(
  Object.entries({
    government: 'gov',
    education: 'edu',
    restaurant: 'local',
    salon: 'local',
    professionalservice: 'local',
    medicalbusiness: 'healthcare',
    legalservice: 'legal',
  }),
);

function siteUrl(value, base) {
  if (typeof value !== 'string' || !value.trim())
    throw Error('Expected a nonempty URL or pathname');
  const url = new URL(value, base);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
    throw Error('Expected an HTTP(S) site URL');
  return url;
}

function route(path) {
  return path.replace(/\/+$/, '').replace(/\/index\.html$|\.html$/, '') || '/';
}

function sourcePath(value) {
  if (typeof value !== 'string' || !/^(?:https?:\/\/|\/(?!\/))/i.test(value))
    throw Error('Expected a site URL or absolute path');
  return siteUrl(value, 'https://source.example').pathname;
}

function languagePlan(metadata) {
  if (!Object.hasOwn(metadata, 'locales') && !Object.hasOwn(metadata, 'secondary_locales'))
    throw Error('Expected locale plan');
  const {
    locales = [],
    secondary_locales = [],
    primary_locale = 'en',
    translation_strategy = 'full_route_alt',
    hreflang_pairs = [],
  } = metadata;
  if (
    primary_locale !== 'en' ||
    !Array.isArray(locales) ||
    !Array.isArray(secondary_locales) ||
    !Array.isArray(hreflang_pairs)
  )
    throw Error('Invalid English-default locale plan');
  const selected = [...locales];
  for (const entry of secondary_locales) {
    const strategy = entry.translation_strategy ?? translation_strategy;
    if (!['full_route_alt', 'none', 'hreflang_only'].includes(strategy))
      throw Error('Invalid translation strategy');
    if (strategy === 'full_route_alt') selected.push(entry.code);
  }
  if (!selected.every((l) => typeof l === 'string' && l.length > 0))
    throw Error('Expected a list of locale codes');
  const unique = new Map([['en', 'en']]);
  for (const loc of selected) {
    const [key] = Intl.getCanonicalLocales(loc);
    if (!unique.has(key)) unique.set(key, loc);
  }
  const prefixes = new Set(unique.values());
  prefixes.delete('en');
  const translated = new Map(),
    source = new Map();
  for (const pair of hreflang_pairs) {
    const english = route(sourcePath(pair.en));
    if (/^\/en(?:\/|$)/.test(english) || prefixes.has(english.split('/', 2)[1]))
      throw Error('Expected unprefixed English path');
    for (const locale of prefixes) {
      if (!Object.hasOwn(pair, locale)) continue;
      const target = route(sourcePath(pair[locale]));
      const key = mirror(locale, english);
      if (target.split('/', 2)[1] !== locale || translated.has(key) || source.has(target))
        throw Error('Invalid or repeated translation for ' + key);
      translated.set(key, target);
      source.set(target, english);
    }
  }
  function basePath(path) {
    if (source.has(path)) return source.get(path);
    const segment = path.split('/', 2)[1];
    return prefixes.has(segment) ? path.slice(segment.length + 1) || '/' : path;
  }
  return { locales: [...unique.values()], translated, basePath };
}

function configuration() {
  const { values } = parseArgs({
    options: { dir: { type: 'string', default: '.' }, 'deployed-url': { type: 'string' } },
  });
  const dir = resolve(values.dir);
  const deployed = values['deployed-url'] === undefined ? null : siteUrl(values['deployed-url']);
  if (deployed && (deployed.pathname !== '/' || deployed.search || deployed.hash))
    throw Error('--deployed-url must be a site origin');
  function read(name, fallback) {
    const path = join(dir, '_' + name + '.json');
    if (!existsSync(path) && fallback !== undefined) return fallback;
    try {
      return JSON.parse(readFileSync(path, 'utf8'));
    } catch (err) {
      throw Error(path + ' ' + err.message);
    }
  }
  const research = read('research', {});
  const plan = read('page_set_gap', { canonical_floor_routes: [] });
  const briefs = read('jewels', []);
  const type = read('org_type', { org_type: plan.org_type ?? research.category ?? 'local' })
    .org_type.trim()
    .toLowerCase();
  const org = aliases.get(type) ?? type;
  if (!Object.hasOwn(ORG_FLOORS, org)) throw Error('Unknown organization type ' + org);
  const { locales, translated, basePath } = languagePlan(read('locales', { locales: ['en'] }));
  const inputPath = (value) => basePath(route(sourcePath(value)));
  const keep = new Set(),
    retired = new Set();
  const inventory = read('url_inventory');
  if (!Array.isArray(inventory)) throw Error('Expected an array in _url_inventory.json');
  for (const { url, classification } of inventory) {
    const original = sourcePath(url);
    const path = route(original);
    if (!['keep', '301', 'merge', 'drop'].includes(classification))
      throw Error('Invalid inventory classification');
    if (classification === 'keep') keep.add(basePath(path));
    if (classification === '301' || CRUFT_RE.test(path)) retired.add(original);
  }
  const planned = new Set([
    ...keep,
    ...plan.canonical_floor_routes.map(inputPath),
    ...briefs.map((b) => inputPath(b.route)),
  ]);
  return {
    dir,
    origin: deployed?.origin,
    org,
    locales,
    translated,
    keep,
    retired,
    planned,
  };
}

function sitemap(xml, origin) {
  const parser = new SaxesParser({ xmlns: true });
  const pages = new Set();
  let depth = 0,
    namespace,
    value,
    found;
  parser.on('doctype', () => {
    throw Error('Unexpected sitemap doctype');
  });
  parser.on('opentag', ({ uri, local }) => {
    depth++;
    if (depth === 1) {
      if (local !== 'urlset' || (uri && uri !== 'http://www.sitemaps.org/schemas/sitemap/0.9'))
        throw Error('Expected a sitemap urlset');
      namespace = uri;
    } else if (depth === 2) {
      if (local !== 'url' || uri !== namespace) throw Error('Expected a sitemap url');
      found = false;
    } else if (depth === 3 && local === 'loc' && uri === namespace) {
      if (found) throw Error('Duplicate sitemap loc');
      value = '';
    } else if (value !== undefined) throw Error('Nested markup in sitemap loc');
  });
  const append = (text) => {
    if (value !== undefined) value += text;
  };
  parser.on('text', append);
  parser.on('cdata', append);
  parser.on('closetag', () => {
    if (depth === 3 && value !== undefined) {
      const url = siteUrl(value.trim());
      origin ??= url.origin;
      if (url.origin !== origin) throw Error('Unexpected sitemap origin ' + url.origin);
      pages.add(route(url.pathname));
      value = undefined;
      found = true;
    }
    if (depth === 2 && !found) throw Error('Missing sitemap loc');
    depth--;
  });
  parser.write(xml).close();
  return pages;
}

function builtPages(dir) {
  const routes = new Set();
  function walk(folder, prefix) {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      const path = prefix + '/' + encodeURIComponent(entry.name);
      if (entry.isDirectory()) walk(join(folder, entry.name), path);
      else if (entry.isFile() && entry.name.endsWith('.html') && entry.name !== '404.html')
        routes.add(route(path));
    }
  }
  if (existsSync(dir)) walk(dir, '');
  const file = join(dir, 'sitemap.xml');
  if (existsSync(file)) for (const path of sitemap(readFileSync(file, 'utf8'))) routes.add(path);
  return routes;
}

function mirror(locale, path) {
  return locale === 'en' ? path : '/' + locale + (path === '/' ? '' : path);
}

function compare({ org, locales, keep, planned, translated }, pages, cruft, errors) {
  const floor = ORG_FLOORS[org];
  const required = new Set(planned);
  let filled = planned.size - keep.size;
  for (const [name, count] of [
    ['standard', floor.standard],
    ['jewel', floor.jewels],
  ]) {
    for (let i = Math.min(filled, count); i < count; i++)
      required.add('__' + name + '_' + i + '__');
    filled = Math.max(0, filled - count);
  }
  const expected = new Set();
  const missing = new Set();
  const buckets = new Map(locales.map((l) => [l, new Set()]));
  for (const path of pages) {
    const segment = path.split('/', 2)[1];
    if (segment === 'en') errors.push('Expected an unprefixed English route for ' + path);
    else (buckets.get(segment) || buckets.get('en')).add(path);
  }
  const english = buckets.get('en');
  const available = [...english].filter((p) => !keep.has(p)).length;
  const standardGap = Math.max(0, floor.standard - available);
  const jewelGap = Math.max(0, floor.jewels - Math.max(0, available - floor.standard));
  if (standardGap) missing.add('__' + standardGap + '_standard_pages_missing_for_' + org + '__');
  if (jewelGap) missing.add('__' + jewelGap + '_jewel_pages_missing_for_' + org + '__');
  const perLocale = {};
  for (const locale of locales) {
    const bucket = buckets.get(locale);
    const counterpart = (path) => {
      const key = mirror(locale, path);
      return translated.get(key) ?? key;
    };
    for (const path of required) {
      if (path.startsWith('__')) expected.add(locale === 'en' ? path : locale + ':' + path);
      else {
        const target = counterpart(path);
        expected.add(target);
        if (!bucket.has(target)) missing.add(target);
      }
    }
    if (locale === 'en') continue;
    const seen = new Set();
    for (const path of english) {
      const target = counterpart(path);
      if (!bucket.has(target)) missing.add(target);
      if (seen.has(target)) errors.push('Multiple English routes share ' + target);
      seen.add(target);
    }
    perLocale[locale] = bucket.size;
    if (bucket.size < required.size)
      missing.add(
        '__locale_' + locale + '_mirror_incomplete_' + bucket.size + '_of_' + required.size + '__',
      );
  }
  return {
    expected_routes: [...expected],
    deployed_routes: [...pages],
    missing: [...missing],
    cruft_still_serving: [...cruft],
    errors,
    pass_fail: missing.size || cruft.size || errors.length ? 'fail' : 'pass',
    summary: {
      expected_count: expected.size,
      deployed_count: pages.size,
      missing_count: missing.size,
      cruft_count: cruft.size,
      floor,
      org_type: org,
      locale_count: locales.length,
      locales,
      per_locale_deployed: perLocale,
      keep_count: keep.size,
    },
  };
}

async function main() {
  const config = configuration();
  const { dir, origin, retired, org } = config;
  const errors = [];
  const request = (path) =>
    fetch(origin + path, {
      headers: REAL_HEADERS,
      redirect: 'manual',
      signal: AbortSignal.timeout(10000),
    });
  let pages = new Set();
  try {
    if (origin) {
      const response = await request('/sitemap.xml');
      if (!response.ok) {
        await response.body?.cancel();
        throw Error('Sitemap returned HTTP ' + response.status);
      }
      pages = sitemap(await response.text(), origin);
    } else pages = builtPages(join(dir, 'dist'));
  } catch (err) {
    errors.push('Route discovery failed: ' + err.message);
  }
  const cruft = new Set([...pages].filter((p) => CRUFT_RE.test(p) || retired.has(p)));
  if (origin) {
    for (const path of retired) {
      try {
        const response = await request(path);
        await response.body?.cancel();
        if (response.status === 200) cruft.add(path);
        else if (response.status !== 301 || !response.headers.get('location')?.trim())
          errors.push(path + ' expected 301 with Location, received ' + response.status);
      } catch (err) {
        errors.push(path + ' check failed: ' + err.message);
      }
    }
  }
  const report = compare(config, pages, cruft, errors);
  writeFileSync(join(dir, '_route_inventory_gap.json'), JSON.stringify(report, null, 2) + '\n');
  const { expected_count, deployed_count } = report.summary;
  const status = label + ' ' + org + ' expected=' + expected_count + ' deployed=' + deployed_count;
  if (report.pass_fail === 'fail') {
    console.error(status + ' BUILD GATE FAILED. See _route_inventory_gap.json');
    for (const issue of [...errors, ...report.missing, ...cruft].slice(0, 20))
      console.error('  ' + issue);
    process.exitCode = 1;
  } else console.log(status + ' passed');
}

main().catch((err) => {
  console.error(label, err.message);
  process.exitCode = 2;
});
