#!/usr/bin/env node
// Check public business contacts in generated HTML. No network or model access.
// Usage: node validate-nap-consistency.mjs <project with _research.json and dist/>
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { buildFiles, decode, inspectDocument, isOfflineFallback } from './_offline-document.mjs';

function stop(reason) {
  console.error('[validate-nap-consistency] ' + reason);
  process.exit(1);
}
const root = resolve(process.argv[2] || '.');
const dist = existsSync(join(root, 'dist')) ? join(root, 'dist') : root;
let research;
try {
  research = JSON.parse(readFileSync(join(root, '_research.json'), 'utf8'));
} catch {
  stop('Missing or unreadable _research.json');
}
if (!research || typeof research !== 'object' || Array.isArray(research))
  stop('Invalid research document');
const business = research.business ?? research.profile;
if (!business || typeof business !== 'object' || Array.isArray(business))
  stop('Missing business profile');
const mode = research.mode || business.type || business.business_type;
if (
  mode !== 'local-business' &&
  !/restaurant|salon|barber|medical|dental|clinic|store|shop|gym|fitness|spa/i.test(
    business.business_type || business.category || mode || '',
  )
) {
  console.log('[validate-nap-consistency] Skipping non-local business');
  process.exit(0);
}

const text = (value) => (typeof value === 'string' ? value.trim() : '');
const normalize = (value) =>
  value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s,]+/gu, ' ')
    .trim();
const digits = (value) => value.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
const name = normalize(text(business.name));
const address = text(business.formatted_address) || text(business.address);
const mobile = 'service_area_only' in business ? business.service_area_only : false;
if (typeof mobile !== 'boolean') stop('service_area_only must be a boolean');
const location = normalize(mobile ? text(business.service_area) : address);
const phone = digits(text(business.formatted_phone_number) || text(business.phone));
if (!name || !location || phone.length < 7 || phone.length > 15)
  stop(
    'Require a business name, public phone and ' +
      (mobile ? 'service_area' : 'public street address'),
  );
const street = normalize(address.split(',')[0]);
const failures = [];
let pages = 0;
const unpack = (value) => {
  const decoded = decode(value).replace(/\+/g, ' ');
  try {
    return decodeURIComponent(decoded);
  } catch {
    return decoded;
  }
};
for (const file of buildFiles(dist)) {
  if (!/\.html?$/i.test(file)) continue;
  const rel = relative(dist, file).replaceAll('\\', '/');
  const html = readFileSync(file, 'utf8');
  const fail = (reason) => failures.push(rel + ': ' + reason);
  const { textNodes, links, frames } = inspectDocument(html);
  const body = normalize(textNodes.join(' '));
  if (mobile && street && (body.includes(street) || normalize(unpack(html)).includes(street)))
    fail('private street appears in published HTML');
  if (/(^|\/)admin\/|(^|\/)(404|500)\.html?$/i.test(rel) || isOfflineFallback(dist, file)) continue;
  pages++;
  if (!body.includes(name)) fail('missing business name');
  if (!body.includes(location)) fail('missing public location');
  const phones = textNodes.flatMap((part) => part.match(/\+?\d[\d().\s-]{5,}\d/g) ?? []);
  if (!phones.some((value) => digits(value) === phone)) fail('missing public phone');
  for (const { href } of links) {
    if (/^tel:/i.test(href) && digits(unpack(href.slice(4).split(';')[0])) !== phone)
      fail('tel link mismatch');
  }
  for (const src of [...frames, ...links.map((link) => link.href)]) {
    let url;
    try {
      url = new URL(src, 'https://static.invalid');
    } catch {
      continue;
    }
    if (!/^(?:www\.)?google\.com$/.test(url.hostname) || !url.pathname.startsWith('/maps'))
      continue;
    const query = url.searchParams.get('q') || url.searchParams.get('query');
    if (!query || query.startsWith('place_id:')) {
      console.warn(rel + ': verify map target in browser');
      continue;
    }
    if (!normalize(query).includes(location)) fail('map query differs from public location');
  }
}
if (!pages) stop('No public HTML pages found');
if (failures.length) stop(failures.join('\n'));
console.log('[validate-nap-consistency] Verified public contact text on ' + pages + ' pages');
