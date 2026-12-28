# Local evidence contract

- The configured grant is a planning assumption. No authoritative wallet source is connected.
- [VoiceKit quickstart](https://docs.voicekit.com/quickstart/) describes workflow calls. It does not establish account balances or confirm the configured synthesis endpoints.
- Report estimates only from explicit [finite values](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
  Compare thresholds before [display rounding](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/toFixed).
- Return local voice plans without contacting a provider. Keep source text out of preview receipts.
- Enforce [GA4 name and parameter limits](https://developers.google.com/analytics/devguides/collection/protocol/ga4/sending-events)
  and [session shape](https://developers.google.com/analytics/devguides/collection/protocol/ga4/reference).
- Distinguish local checks from [provider validation](https://developers.google.com/analytics/devguides/collection/protocol/ga4/validating-events).

The library requires identity fields, while an incomplete local preview can omit them.
Both preserve supplied names, accept scalar parameters and enforce a nonzero
[W3C trace ID](https://www.w3.org/TR/trace-context/) when supplied.
The standalone runner cannot import the repository library in single-file installations.
A shared fixture compares their outputs. The library retains its telemetry redaction pass.
