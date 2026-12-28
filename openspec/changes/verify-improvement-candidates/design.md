# Replaying selection decisions

## Decision

Reuse the evaluator to derive the ranking from its saved inputs. Compare the complete replay digest after checking the stored digest. This checks internal consistency only. It cannot establish who produced the inputs or authorize external actions.

Retain sorted prior fingerprints when present. Reuse the repository's recorded-instant checker before comparing times at millisecond resolution.

## Section research

### fixtures/orchestration/improvement-phase/candidates.json

- Lines 1–6. Bind the fixture to its synthetic revision, run and evaluation time. [git](https://git-scm.com/docs/gitrevisions).
- Lines 7–8. Cap accepted work at two proposals per phase. [budget](https://kanbanguides.org/english/).
- Lines 9–20. Keep the local retry proposal within score bounds. [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 21–30. Record authority and objective acceptance before promotion. [evidence](https://www.w3.org/TR/prov-dm/).
- Lines 31–42. The external proposal clears numeric thresholds. [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 43–52. Missing authority remains decisive despite high confidence. [evidence](https://www.w3.org/TR/prov-dm/).
- Lines 53–64. Keep the conflicting alternative competitive to exercise conflict precedence. [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 65–73. Record the decision conflict separately from scope. [evidence](https://www.w3.org/TR/prov-dm/).

### bin/recursive-improvement.ts

- Lines 1–26. Separate policy fields from candidate attributes. [types](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 27–34. Normalize equivalent text before hashing titles. [nfc](https://www.unicode.org/reports/tr15/).
- Lines 35–47. Check finite scores and validate policy weights. [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 48–53. Track distinct selections within capacity. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 54–68. Preserve the individual scoring reasons. [number](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite).
- Lines 69–82. Rank qualified proposals before applying work limits. [sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort).
- Lines 83–101. Bound the search even when new candidates keep arriving. [state](https://www.w3.org/TR/scxml/).
- Lines 102–122. Keep authority evidence and trace IDs alongside the result. [evidence](https://www.w3.org/TR/prov-dm/).
- Lines 123–137. Optional history preserves compatibility with ordinary receipts. [types](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 138–168. Capture refreshes, decisions and reopenings for replay. [state](https://www.w3.org/TR/scxml/).
- Lines 169–181. Hash canonical phase and convergence records separately. [crypto](https://nodejs.org/api/crypto.html).
- Lines 182–189. Require meaningful text and derive trace identifiers. [evidence](https://www.w3.org/TR/prov-dm/).
- Lines 190–201. Reject invalid evaluation times before scoring. [date](https://www.rfc-editor.org/rfc/rfc3339.html).
- Lines 202–215. Derive reasons from source records and sort with a tie breaker. [sort](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort).
- Lines 216–223. Apply capacity and deduplication to eligible rows only. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 224–234. Snapshot nested inputs and sort nonempty prior history. [clone](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).
- Lines 235–239. Gate the phase on completion. [state](https://www.w3.org/TR/scxml/).
- Lines 240–250. Check integrity first, then reproduce all derived decisions. [verify](https://slsa.dev/spec/v1.2/verifying-artifacts).
- Lines 251–258. Verify receipts at persistence boundaries. [fs](https://nodejs.org/api/fs.html).
- Lines 259–267. Initialize convergence from the verified phase. [state](https://www.w3.org/TR/scxml/).
- Lines 268–282. Validate IDs and real calendar times before ordering refreshes. [date](https://www.rfc-editor.org/rfc/rfc3339.html).
- Lines 283–307. Derive the consecutive stable round count from recorded evidence. [state](https://www.w3.org/TR/scxml/).
- Lines 308–323. Require changed evidence to reopen work. [evidence](https://www.w3.org/TR/prov-dm/).
- Lines 324–339. Reconstruct nested events before accepting a convergence record. [verify](https://slsa.dev/spec/v1.2/verifying-artifacts).
- Lines 340–347. Recheck persisted convergence before use. [fs](https://nodejs.org/api/fs.html).
- Lines 348–360. Translate accepted decisions into traceable requirements. [evidence](https://www.w3.org/TR/prov-dm/).
- Lines 361–365. Pass verified requirements into the delivery compiler. [provenance](https://slsa.dev/spec/v1.2/provenance).

### tests/recursive-improvement-phase.test.ts

- Lines 1–25. Use the built-in test runner and offline dependencies. [test](https://nodejs.org/api/test.html).
- Lines 26–33. Read fixture data relative to the module. [fs](https://nodejs.org/api/fs.html).
- Lines 34–44. Check rank, authority and conflict outcomes. [assert](https://nodejs.org/api/assert.html).
- Lines 45–55. Exercise digest verification after mutation. [crypto](https://nodejs.org/api/crypto.html).
- Lines 56–72. Check traceability through delivery compilation. [provenance](https://slsa.dev/spec/v1.2/provenance).
- Lines 73–79. Reject missing proof or subjective checks. [evidence](https://www.w3.org/TR/prov-dm/).
- Lines 80–87. Require a completed orchestration. [state](https://www.w3.org/TR/scxml/).
- Lines 88–98. Require distinct refreshes before convergence. [state](https://www.w3.org/TR/scxml/).
- Lines 99–106. Reset the streak when new findings arrive. [evidence](https://www.w3.org/TR/prov-dm/).
- Lines 107–115. Check evidence stability across rounds. [state](https://www.w3.org/TR/scxml/).
- Lines 116–132. Persist and reopen convergence with changed evidence. [fs](https://nodejs.org/api/fs.html).
- Lines 133–165. Check reuse citations and separate admission decisions. [evidence](https://www.w3.org/TR/prov-dm/).
- Lines 166–176. Check that later caller mutations leave snapshots unchanged. [clone](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).
- Lines 177–191. Exercise malformed and replayed refreshes. [date](https://www.rfc-editor.org/rfc/rfc3339.html).
- Lines 192–202. Recheck nested receipts under a recomputed outer digest. [verify](https://slsa.dev/spec/v1.2/verifying-artifacts).
- Lines 203–211. Confirm the independent serializer reproduces the original digest. [json](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify).
- Lines 212–225. Reject omissions, inconsistent scope, altered inputs and stray task IDs. [assert](https://nodejs.org/api/assert.html).
- Lines 226–242. Round-trip sorted prior history and reject contradictory replay. [set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 243–247. Pair a non-leap February rejection with a valid leap day. [date](https://www.rfc-editor.org/rfc/rfc3339.html).
- Lines 248–252. Reject dates that permissive parsing can normalize. [parse](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse).
