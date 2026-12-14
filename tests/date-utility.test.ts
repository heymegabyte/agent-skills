import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import {
  InvalidDateError, addDuration, formatHuman, formatISO, isValidDate, parseFlexible, relative,
} from '../template/utils/date.ts';

const july = new Date('2024-07-04T00:00:00.000Z');
const epoch = new Date(0);

test('accept genuine dates across realms and reject impostors and invalid values', () => {
  assert.ok(isValidDate(july));
  assert.ok(isValidDate(runInNewContext('new Date(0)')));
  for (const value of [NaN, null, '2024-01-01', new Date(NaN), Object.create(Date.prototype)]) {
    assert.equal(isValidDate(value), false);
  }
  assert.equal(formatISO(july), '2024-07-04T00:00:00.000Z');
  const bad = new Date(NaN);
  for (const call of [() => formatISO(bad), () => formatHuman(bad), () => relative(bad),
    () => relative(epoch, bad), () => addDuration(bad, {}), () => parseFlexible('bad')]) {
    assert.throws(call, InvalidDateError);
  }
});

test('time and date styles work alone and together in an explicit zone', () => {
  for (const options of [
    { dateStyle: 'long', timeStyle: 'short' },
    { dateStyle: 'medium', timeStyle: 'full' },
    { dateStyle: 'short', timeStyle: 'long' },
  ] as const) {
    const timeZone = 'America/Los_Angeles';
    const expected = new Intl.DateTimeFormat('en-US', { ...options, timeZone }).format(july);
    assert.equal(formatHuman(july, ['en-US'], { ...options, timeZone, includeTime: true }), expected);
    if (options.dateStyle === 'medium') {
      assert.equal(formatHuman(july, 'en-US', { timeStyle: options.timeStyle, timeZone, includeTime: true }), expected);
    }
    if (options.timeStyle === 'short') {
      assert.equal(formatHuman(july, 'en-US', { dateStyle: options.dateStyle, timeZone, includeTime: true }), expected);
    }
  }
  assert.match(formatHuman(july, 'en-US', { timeZone: 'UTC' }), /Jul 4, 2024/);
  assert.match(formatHuman(july, 'en-US', { includeTime: true }), /\d{1,2}:\d{2}/);
  assert.throws(() => formatHuman(july, 'en-US', { timeZone: 'Invalid/Zone' }), RangeError);
});

test('relative rounds half steps symmetrically and avoids overflow units', () => {
  assert.equal(relative(epoch, epoch), 'now');
  assert.equal(relative(new Date(-1500), epoch), '2 seconds ago');
  assert.equal(relative(new Date(1500), epoch), 'in 2 seconds');
  assert.equal(relative(new Date(-3 * 3600000), epoch), '3 hours ago');
  assert.equal(relative(new Date(2 * 86400000), epoch), 'in 2 days');
  for (const [ms, unit] of [[60000, 'minute'], [3600000, 'hour'], [86400000, 'day'], [604800000, 'week']] as const) {
    assert.equal(relative(new Date(ms - 1), epoch), relative(new Date(ms), epoch), unit);
  }
});

test('UTC arithmetic preserves overflow semantics and rejects out-of-range results', () => {
  assert.equal(formatISO(addDuration(july, { days: 7, hours: 3 })), '2024-07-11T03:00:00.000Z');
  assert.equal(formatISO(addDuration(july, { weeks: 1 })), '2024-07-11T00:00:00.000Z');
  assert.equal(formatISO(addDuration(new Date('2024-01-31'), { months: 1 })), '2024-03-02T00:00:00.000Z');
  assert.equal(formatISO(addDuration(new Date('2024-02-29'), { years: 1 })), '2025-03-01T00:00:00.000Z');
  assert.equal(addDuration(epoch, { minutes: -1, seconds: 60, milliseconds: 1 }).getTime(), 1);
  assert.equal(july.toISOString(), '2024-07-04T00:00:00.000Z');
  assert.throws(() => addDuration(july, { days: Infinity }), TypeError);
  assert.throws(() => addDuration(new Date(8640000000000000), { milliseconds: 1 }), InvalidDateError);
});

test('parse formats without remapping early years or guessing offsets', () => {
  for (const text of ['2024-07-04', ' 7/4/2024 ', '07/04/2024', '2024-07-04T00:00Z',
    'Thu, 04 Jul 2024 00:00:00 +0000', 'Thu, 4 Jul 2024 00:00:00 GMT',
    'Wed, 03 Jul 2024 20:00:00 -0400', '2024-07-04T05:30:00+05:30']) {
    assert.equal(parseFlexible(text).getTime(), july.getTime(), text);
  }
  assert.equal(formatISO(parseFlexible('01/01/0099')), '0099-01-01T00:00:00.000Z');
  assert.equal(formatISO(parseFlexible('0000-02-29')), '0000-02-29T00:00:00.000Z');
  assert.equal(formatISO(parseFlexible('2024-02-29T23:59:59.123456-0300')), '2024-03-01T02:59:59.123Z');
  assert.equal(formatISO(parseFlexible('2024-07-04T12:00:00Z')), '2024-07-04T12:00:00.000Z');
});

test('reject invalid dates before converting the timezone', () => {
  for (const text of ['2024-02-30', '1900-02-29', '2100-02-29T12:00:00+01:00', '2024-04-31T00:10:00+14:00',
    '02/29/2023', '6/31/2024', '13/1/2020', 'Thu, 31 Apr 2025 00:00:00 GMT',
    'Fri, 04 Jul 2024 12:00:00 +0000', 'Thu, 04 Jul 2024 12:00:00 +0260',
    '2024-01-01T11:61:00Z', '2024-01-01T24:00:01Z', '2024-01-01T00:00+24:00', 'not-a-date']) {
    assert.throws(() => parseFlexible(text), InvalidDateError, text);
  }
});

test('floating timestamps remain local and UTC arithmetic survives DST in three zones', () => {
  const source = new URL('../template/utils/date.ts', import.meta.url).href;
  for (const [TZ, expected] of [['UTC', 12], ['America/New_York', 16], ['Asia/Kathmandu', 6]] as const) {
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', `
      import { addDuration, parseFlexible } from ${JSON.stringify(source)};
      const start = parseFlexible('2024-03-09T12:00:00');
      const end = addDuration(start, { days: 1 });
      console.log(JSON.stringify([parseFlexible('2024-03-10T12:00').getUTCHours(),
        parseFlexible('2024-03-10').getUTCHours(), end - start]));
    `], { env: { TZ, PATH: process.env.PATH }, encoding: 'utf8', timeout: 15000 });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), [expected, 0, 86400000], TZ);
  }
});

test('all month ends in a Gregorian cycle reject the next numbered day', () => {
  for (let year = 2000; year < 2400; year++) {
    for (let month = 1; month <= 12; month++) {
      const last = new Date(Date.UTC(year, month, 0));
      const iso = last.toISOString().slice(0, 10);
      assert.equal(parseFlexible(iso).getTime(), last.getTime());
      assert.throws(() => parseFlexible(iso.slice(0, 8) + (last.getUTCDate() + 1)), InvalidDateError);
    }
  }
});

test('end-of-day precision, malformed offsets and the Intl fallback', () => {
  assert.equal(formatISO(parseFlexible('2024-07-03T24:00:00.000Z')), july.toISOString());
  assert.throws(() => parseFlexible('2024-07-03T24:00:00.0001Z'), InvalidDateError);
  assert.throws(() => parseFlexible('2024-07-04T00:00:00-00:60'), InvalidDateError);
  assert.throws(() => parseFlexible('Thu, 04 xyz 2024 00:00:00 GMT'), InvalidDateError);
  const descriptor = Object.getOwnPropertyDescriptor(Intl, 'RelativeTimeFormat')!;
  try {
    Object.defineProperty(Intl, 'RelativeTimeFormat', { value: undefined, configurable: true });
    assert.equal(relative(new Date(-500), epoch), '1 second ago');
    assert.equal(relative(new Date(499), epoch), 'now');
    assert.equal(relative(new Date(2 * 365 * 86400000), epoch), 'in 2 years');
  } finally {
    Object.defineProperty(Intl, 'RelativeTimeFormat', descriptor);
  }
});
