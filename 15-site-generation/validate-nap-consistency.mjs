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
const mobile = 'service_area_only' in business ? business.service_area_only : false;
if (typeof mobile !== 'boolean') stop('service_area_only must be a boolean');
const mode = research.mode || business.type || business.business_type;
if (
  !mobile &&
  mode !== 'local-business' &&
  !/restaurant|salon|barber|medical|dental|clinic|store|shop|gym|fitness|spa/i.test(
    [business.business_type, business.category, mode]
      .filter((value) => typeof value === 'string')
      .join(' '),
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
// Avoid treating a longer number, name or town as a match for a shorter one.
function containsLabel(value, label) {
  const word = /[\p{L}\p{M}\p{N}]/u;
  for (let at = value.indexOf(label); at >= 0; at = value.indexOf(label, at + 1)) {
    if (word.test(label[0]) && word.test(value[at - 1] ?? '')) continue;
    if (word.test(label.at(-1)) && word.test(value[at + label.length] ?? '')) continue;
    return true;
  }
  return false;
}
function subscriber(value) {
  if (!/^\+?[\d().\s-]+$/.test(value)) return '';
  const number = value.replace(/\D/g, '');
  if (number.length < 7 || number.length > 15) return '';
  return number.replace(/^1(?=\d{10}$)/, '');
}
const name = normalize(text(business.name));
const addresses = [text(business.formatted_address), text(business.address)].filter(Boolean);
const location = normalize(mobile ? text(business.service_area) : (addresses[0] ?? ''));
const phone = subscriber(text(business.formatted_phone_number) || text(business.phone));
if (!name || !location || !phone)
  stop(
    'Require a business name, public phone and ' +
      (mobile ? 'service_area' : 'public street address'),
  );
const streets = mobile
  ? addresses.map((address) => normalize(address.split(',')[0])).filter(Boolean)
  : [];
const failures = [];
let pages = 0;
let documents = 0;
function unpack(value) {
  // Decode separate percent runs so a literal percentage elsewhere cannot hide a URL.
  return decode(value)
    .replace(/\+/g, ' ')
    .replace(/(?:%[\da-f]{2})+/gi, (part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    })
    .replace(/\\u([\da-f]{4})/gi, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)));
}
function privateStreet(value) {
  return streets.some((street) => value.includes(street));
}
let files;
try {
  files = buildFiles(dist);
} catch {
  stop('Unreadable build directory');
}
for (const file of files) {
  const rel = relative(dist, file).replaceAll('\\', '/');
  if (file !== join(root, '_research.json') && /(^|\/)_research\.json$/i.test(rel))
    stop('Private research document in published output');
  if (!/\.html?$/i.test(file)) continue;
  let html;
  try {
    html = readFileSync(file, 'utf8');
  } catch {
    stop('Unreadable HTML document');
  }
  const label = 'HTML document ' + ++documents;
  const fail = (reason) => failures.push(label + ': ' + reason);
  const { textNodes, links, frames } = inspectDocument(html);
  const body = normalize(textNodes.join(' '));
  if (
    streets.length &&
    (streets.some((street) => body.replaceAll(' ', '').includes(street.replaceAll(' ', ''))) ||
      privateStreet(normalize(unpack(html))) ||
      privateStreet(normalize(unpack(rel))))
  )
    fail('private street appears in published HTML');
  if (/(^|\/)admin\/|(^|\/)(404|500)\.html?$/i.test(rel) || isOfflineFallback(dist, file)) continue;
  pages++;
  if (!containsLabel(body, name)) fail('missing business name');
  if (!containsLabel(body, location)) fail('missing public location');
  const phones = textNodes.flatMap((part) => part.match(/\+?\d[\d().\s-]{5,}\d/g) ?? []);
  if (!phones.some((value) => subscriber(value) === phone)) fail('missing public phone');
  for (const { href } of links) {
    const target = href.replace(/[\n\r\t]/g, '');
    if (!/^tel:/i.test(target)) continue;
    let number;
    try {
      number = decodeURIComponent(target.slice(4).split(';')[0]);
    } catch {
      number = '';
    }
    if (subscriber(number) !== phone) fail('tel link mismatch');
  }
  for (const src of [...frames, ...links.map((link) => link.href)]) {
    let url;
    try {
      url = new URL(src, 'https://static.invalid');
    } catch {
      continue;
    }
    if (!(
      url.hostname === 'maps.google.com' ||
      (/^(?:www\.)?google\.com$/.test(url.hostname) && /^\/maps(?:\/|$)/.test(url.pathname))
    ))
      continue;
    const targets = ['q', 'query', 'destination'].flatMap((key) => url.searchParams.getAll(key));
    if (!targets.length || targets.some((target) => !target || target.startsWith('place_id:')))
      console.warn(label + ': verify map target in browser');
    for (const target of targets) {
      if (target && !target.startsWith('place_id:') && !containsLabel(normalize(target), location))
        fail('map query differs from public location');
    }
  }
}
if (!pages) stop('No public HTML pages found');
if (failures.length) stop(failures.join('\n'));
console.log('[validate-nap-consistency] Verified public contact text on ' + pages + ' pages');
