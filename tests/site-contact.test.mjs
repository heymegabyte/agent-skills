import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(
  new URL('../15-site-generation/validate-nap-consistency.mjs', import.meta.url),
);
const shop = {
  name: 'Pine & Elm',
  formatted_address: '10 Pine St, North Bay',
  formatted_phone_number: '+1 212 555 0142',
};
const contact = '<strong>Pine &amp; Elm</strong><a href="tel:+12125550142">(212) 555-0142</a>';
const address = '<span>10 Pine St</span><br>North Bay';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'business-contact-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, 'dist'));
  return (business, markup, status, { mode = 'local-business', extra } = {}) => {
    writeFileSync(join(root, '_research.json'), JSON.stringify({ mode, business }));
    writeFileSync(join(root, 'dist/index.html'), markup);
    if (extra) writeFileSync(join(root, 'dist', extra), markup);
    const result = spawnSync(process.execPath, [script, root], { encoding: 'utf8', env: {} });
    if (extra) rmSync(join(root, 'dist', extra));
    const output = result.stdout + result.stderr;
    assert.doesNotMatch(
      output,
      /TypeError|SyntaxError|node:internal|API_KEY|10 Pine St|10%20Pine%20St/,
    );
    assert.equal(result.status, status, output);
  };
}

test('storefront requires body evidence, matching tel links and a consistent map query', (t) => {
  const run = fixture(t);
  run(shop, contact + address, 0);
  run(
    shop,
    contact +
      address +
      '<iframe src="https://www.google.com/maps/embed/v1/place?q=10+Other+St"></iframe>',
    1,
  );
  run(shop, contact + address + '<a href = tel:9999999999>Call</a>', 1);
  run(shop, contact + '10 Pine St, Wrong Town', 1);
  run(
    shop,
    '<script>' + shop.name + shop.formatted_address + shop.formatted_phone_number + '</script>',
    1,
  );
  run(shop, 'Pine &amp; Elm ' + address + '<div>212</div><div>555</div><div>0142</div>', 1);
  run(
    shop,
    contact +
      address +
      '<iframe src="https://www.google.com/maps/embed/v1/place?q=10+Pine+St%2C+North+Bay"></iframe>',
    0,
  );
});

test('explicit service area keeps private streets out of the build', (t) => {
  const run = fixture(t);
  const area = { ...shop, service_area_only: true, service_area: 'North Bay' };
  run(area, contact + 'North Bay', 0);
  run({ ...area, formatted_address: undefined }, contact + 'North Bay', 0);
  run(area, contact, 1);
  run(area, contact + 'North Bay <b>10</b> Pine St', 1);
  run(
    area,
    contact + 'North Bay<script type="application/ld+json">{"streetAddress":"10 Pine St"}</script>',
    1,
  );
  run(area, contact + 'North Bay<a href="https://maps.google.com/?q=10%20Pine%20St">Map</a>', 1);
  run({ ...area, service_area_only: 'true' }, contact + 'North Bay', 1);
  run({ ...area, service_area: '' }, contact + 'North Bay', 1);
  run({ ...shop, formatted_address: '' }, contact + 'North Bay', 1);
});

test('public name, street and subscriber must match complete values', (t) => {
  const run = fixture(t);
  run(shop, contact.replace('Elm', 'Elms') + address, 1);
  run(shop, contact + address.replace('10', '110'), 1);
  run(shop, contact + address.replace('Bay', 'Bayview'), 1);
  run(shop, contact + address + '<a href="tel:wrong2125550142">Call</a>', 1);
  run(shop, contact + address + '<a href="tel:%2B1-212-555-0142;ext=12">Call</a>', 0);
  run({ ...shop, formatted_phone_number: 'abc2125550142' }, contact + address, 1);
});
test('map links check directions, subdomains and all target parameters', (t) => {
  const run = fixture(t);
  const page = (src) => contact + address + '<a href="' + src + '">Map</a>';
  run(shop, page('https://maps.google.com/?q=Other'), 1);
  run(shop, page('https://www.google.com/maps/dir/?api=1&destination=Other'), 1);
  run(
    shop,
    page('https://www.google.com/maps/search/?api=1&query=10+Pine+St+North+Bay&query=Other'),
    1,
  );
  run(shop, page('https://www.google.com/maps?q=110+Pine+St+North+Bay'), 1);
  run(
    shop,
    page('https://www.google.com/maps/dir/?api=1&origin=Other&destination=10+Pine+St+North+Bay'),
    0,
  );
  run(shop, page('https://maps.google.com.example/?q=Other'), 0);
});
test('service-area privacy survives escaping, aliases and missing classification', (t) => {
  const run = fixture(t);
  const area = { ...shop, service_area_only: true, service_area: 'North Bay' };
  const page = contact + 'North Bay';
  run(
    area,
    page + '<script type="application/ld+json">{"streetAddress":"10\\u0020Pine St"}</script>',
    1,
  );
  run(area, page + ' 100% <a href="/10%20Pine%20St">Location</a>', 1);
  run({ ...area, address: '50 Oak Ave' }, page + ' 50 Oak Ave', 1);
  run(area, page + ' 10 Pine St', 1, { mode: null });
  run(area, page, 1, { extra: '10 Pine St.html' });
  run(area, page, 1, { extra: '_research.json' });
  run(area, page + ' 10 P<em>ine</em> St', 1);
  run(area, page, 0);
});
