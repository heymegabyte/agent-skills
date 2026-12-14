## Decision

Keep native Date, Intl and all exports in the template barrel. Validate civil dates before offset arithmetic. Preserve UTC midnight for date-only input, local interpretation for floating times and native UTC overflow for duration math. Use Node tests to exercise the shipped module without a Vitest runtime.

## Research by section

### template/utils/date.ts

- Lines 1–30. Keep platform APIs and the typed date error. Direct TypeScript consumers need erasable syntax. [Worker standards](https://developers.cloudflare.com/workers/runtime-apis/web-standards/) [Node TypeScript](https://nodejs.org/api/typescript.html)
- Lines 31–52. Preserve duration units and add the optional display time zone to the formatting options. [Intl options](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat)
- Lines 53–73. Use the intrinsic time value check to distinguish real objects across realms, invalid dates and objects with only the Date prototype. [ECMAScript time values](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-date.prototype.gettime)
- Lines 74–91. Retain millisecond UTC serialization and document extended years. [ISO output](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toISOString) [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339.html)
- Lines 92–137. Use compatible style shortcuts when either style is active. Otherwise preserve the original component defaults. Leave locale selection to the runtime. [ECMA-402](https://tc39.es/ecma402/#sec-intl.datetimeformat) [Node internationalization](https://nodejs.org/api/intl.html)
- Lines 138–165. Keep approximate 30-day months and 365-day years for elapsed labels. The calculation uses duration, independent of civil calendar changes. [ECMAScript dates](https://tc39.es/ecma262/multipage/numbers-and-dates.html)
- Lines 166–206. Round the absolute difference before restoring the sign. Promote rounded seconds, minutes, hours and days at whole-unit boundaries. Keep English fallback and zero handling. [Rounding](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/round) [Relative formatting](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/RelativeTimeFormat)
- Lines 207–254. Apply duration setters to a copy in UTC and check the final native range. Preserve January 31 overflow into March. [Month arithmetic](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/setUTCMonth) [TimeClip](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-timeclip)
- Lines 255–269. Validate calendar fields by round trip with setUTCFullYear so years 0000 through 0099 remain literal. [UTC year behavior](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/UTC) [Full year](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/setUTCFullYear)
- Lines 270–282. Restrict each supported format to its own grammar. Validate offset minutes and hours before converting them to a signed interval. [Timestamp syntax](https://www.rfc-editor.org/rfc/rfc3339.html#section-5.6) [Email syntax](https://www.rfc-editor.org/rfc/rfc5322.html#section-3.3)
- Lines 283–317. Only exact midnight permits hour 24 under the ECMAScript convention. Preserve local DST disambiguation for timestamps without offsets and truncate sub-millisecond fractions. [Date time string format](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-date-time-string-format) [Parsing differences](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse)
- Lines 318–331. Parse US and email dates without implementation-specific guessing. Validate the written weekday before applying the offset. [Email date semantics](https://www.rfc-editor.org/rfc/rfc5322.html#section-3.3) [Earlier email format](https://www.rfc-editor.org/rfc/rfc2822.html#section-3.3)

### tests/date-utility.test.ts

- Lines 1–25. Cover genuine cross-realm dates, invalid values, typed failures and exact ISO output. [Node tests](https://nodejs.org/api/test.html) [Date internal value](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-date.prototype.gettime)
- Lines 26–46. Compare combined styles against the local Intl implementation and check an invalid zone. [Intl options](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat)
- Lines 47–57. Test signed half cases, zero and promotion thresholds with fixed instants. [Math.round](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/round)
- Lines 58–68. Verify UTC duration math, immutable inputs and range failures. [UTC month overflow](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/setUTCMonth)
- Lines 69–89. Exercise all three grammars including early years, day crossings, leap boundaries, inconsistent weekdays and offsets. [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339.html#section-5.7) [RFC 5322](https://www.rfc-editor.org/rfc/rfc5322.html#section-3.3)
- Lines 90–104. Use isolated processes for UTC, New York and Kathmandu. Confirm DST and fractional offsets leave date-only midnight and UTC duration behavior intact. [TZ configuration](https://nodejs.org/api/cli.html#tz) [Child process](https://nodejs.org/api/child_process.html)
- Lines 105–115. Validate the final day and reject its immediate successor within the same month for 4,800 month ends. [Gregorian leap rules](https://www.rfc-editor.org/rfc/rfc3339.html#appendix-C)
- Lines 116–130. Cover end-of-day precision and temporarily remove the relative formatter to test fallback labels. [ECMAScript midnight](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-date-time-string-format) [Intl availability](https://nodejs.org/api/intl.html)

## Verification

Six initial regression groups failed before implementation. Nine passed on Node 24, including a complete Gregorian cycle. Strict TypeScript 7 and the template validator passed. The validator retains its existing consumer Zod warning. No live Worker or browser was used. The supported subset excludes leap seconds.
