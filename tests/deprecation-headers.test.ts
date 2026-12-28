import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DeprecationDateParseError,
  getDeprecationDate,
  isDeprecated,
  setDeprecation,
} from "../template/utils/deprecation-headers.ts";

function context() {
  const headers = new Headers({ Link: '</next>; rel="next"' });
  return {
    headers,
    header(name: string, value: string, options?: { append?: boolean }) {
      if (options?.append) headers.append(name, value);
      else headers.set(name, value);
    },
  };
}

test("the RFC example round trips and preserves other links", () => {
  const c = context();
  setDeprecation(c, {
    deprecation: "2023-07-01T01:59:59.999+02:00",
    sunset: new Date("2024-06-30T23:59:59Z"),
    link: "/migration",
  });
  assert.equal(c.headers.get("deprecation"), "@1688169599");
  assert.equal(c.headers.get("sunset"), "Sun, 30 Jun 2024 23:59:59 GMT");
  assert.equal(c.headers.get("link"), '</next>; rel="next", </migration>; rel="deprecation"');
  assert.equal(getDeprecationDate(c.headers)?.toISOString(), "2023-06-30T23:59:59.000Z");
  assert.equal(isDeprecated(c.headers), true);
});

test("true and absent options announce the current second", () => {
  for (const opts of [{}, { deprecation: true }] as const) {
    const c = context();
    const before = Math.floor(Date.now() / 1000);
    setDeprecation(c, opts);
    const seconds = Number(c.headers.get("Deprecation")?.slice(1));
    assert.ok(seconds >= before && seconds <= Math.floor(Date.now() / 1000));
    assert.equal(c.headers.get("Deprecation"), "@" + seconds);
    assert.equal(c.headers.get("Sunset"), null);
  }
});

test("zero, negative timestamps and equal sunset boundaries are valid", () => {
  const c = context();
  setDeprecation(c, { deprecation: new Date(-1), sunset: "1970-01-01" });
  assert.equal(c.headers.get("Deprecation"), "@-1");
  assert.equal(getDeprecationDate(c.headers)?.getTime(), -1000);
  setDeprecation(c, { deprecation: "1970-01-01", sunset: "1970-01-01" });
  assert.equal(c.headers.get("Deprecation"), "@0");
  assert.equal(getDeprecationDate(c.headers)?.getTime(), 0);
});

test("absent and historic responses remain readable", () => {
  const headers = new Headers();
  assert.equal(isDeprecated(headers), false);
  assert.equal(getDeprecationDate(headers), null);
  headers.set("Deprecation", "true");
  assert.equal(isDeprecated(headers), true);
  assert.equal(getDeprecationDate(headers), null);
  headers.set("Deprecation", "Thu, 01 Jan 2026 00:00:00 GMT");
  assert.equal(getDeprecationDate(headers)?.getTime(), Date.UTC(2026, 0, 1));
});

test("malformed, out-of-range and repeated dates cannot silently parse", () => {
  for (const raw of ["", "false", "1", "@1.5", "@+1", "@999999999999999", "@0000000000000000", "@1, @2"]) {
    assert.throws(() => getDeprecationDate(new Headers({ Deprecation: raw })), {
      name: "DeprecationDateParseError", field: "Deprecation", raw,
    });
  }
});

test("invalid calendar values and reversed dates leave the response intact", () => {
  for (const opts of [
    { deprecation: "2025-02-29" }, { deprecation: new Date(NaN) },
    { sunset: "2025-04-31" }, { sunset: new Date(8640000000000000) },
    { sunset: "2027-02-03T10:00:00" }, { sunset: "2023-01-01" },
  ]) {
    const c = context();
    assert.throws(() => setDeprecation(c, { deprecation: "2024-02-29", ...opts }), DeprecationDateParseError);
    assert.deepEqual([...c.headers], [["link", '</next>; rel="next"']]);
  }
});

test("malformed links fail before any header is committed", () => {
  for (const link of ["", "/guide path", "/a> , </b", "/a\nb", "/bad%xx", "https://["]) {
    const c = context();
    assert.throws(() => setDeprecation(c, { link }), TypeError);
    assert.deepEqual([...c.headers], [["link", '</next>; rel="next"']]);
  }
});
