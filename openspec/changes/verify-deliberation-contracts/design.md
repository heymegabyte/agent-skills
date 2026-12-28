## Review coverage

The ranges below refer to the revised implementation and fixtures. Local requirements govern the allowed provider families and receipt semantics.

### bin/evidence-gated-deliberation.ts

- Lines 1–131 define the source, reviewer and conference contracts. [Type assertions](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html) leave runtime validation to the consumer.
- Lines 132–182 bind exact bytes using [hash input](https://nodejs.org/api/crypto.html) and convert [filesystem paths to URLs](https://nodejs.org/api/url.html). Limit reads to [regular files](https://nodejs.org/api/fs.html) and include sampled sibling content in the digest.
- Lines 183–211 snapshot inputs and responses with [structured cloning](https://nodejs.org/api/globals.html). Check [clock values](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite) before dispatch, strip [fragments](https://developer.mozilla.org/en-US/docs/Web/API/URL/hash) and validate parsed dates. [Date parsing](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse) still accepts some nonstandard formats.
- Lines 212–243 preserve budget and request order across [settled waves](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled). Alternative evidence needs a distinct URL.
- Lines 244–268 compare coverage and receipt digests. Require nonblank waivers and evidence because [empty arrays](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/every) can pass a universal check.
- Lines 269–344 parse critique payloads and constrain [alternative dispositions](https://json-schema.org/understanding-json-schema/reference/enum). Project decision and alternative records onto the [closed schema](https://json-schema.org/understanding-json-schema/reference/object) while retaining the original provider digest.
- Lines 345–385 validate actual brief fields before returning capability labels. Check all blockers and require a literal ready verdict using [strict equality](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Strict_equality).
- Lines 386–432 review [seeded ordering](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort), role assignment and architect eligibility. Roster relevance still depends on lexical overlap.
- Lines 433–494 require unique families, [safe integer](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger) capacity and meaningful capability evidence. Zero capacity stays disabled.
- Lines 495–525 require affirmative decisions and distinct [reviewer identities](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set) drawn from assigned families. The category matcher remains an English heuristic.
- Lines 526–551 verify each exchange digest and participant, family and role tuple. Enforce complete per-round coverage using [sets](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 552–572 isolate callback inputs. Encode each dissent pair as a [JSON array](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify) so a delimiter cannot overwrite an unrelated [map entry](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map/set).

### tests/evidence-gated-deliberation.test.ts

- Lines 1–38 and 332–343 isolate filesystem fixtures with [temporary directories](https://nodejs.org/api/fs.html) and [suite teardown](https://nodejs.org/api/test.html). Exercise byte equality and a filename containing a URL delimiter.
- Lines 39–92 and 344–379 cover dispatch, saturation, clock errors and receipt mutation using [rejection checks](https://nodejs.org/api/assert.html).
- Lines 93–169 and 380–395 exercise identical evidence, seeded selection and malformed provider output against the [decision contract](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 170–219 and 396–419 test limited slots, affirmative availability, distinct reviewers and snapshot stability with [strict comparison](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Strict_equality).
- Lines 220–254 and 420–448 cover convergence, roster fallback and independent dissent using [map semantics](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map/set) and [callback isolation](https://nodejs.org/api/globals.html).
- Lines 255–301 exercise [bounded parallel dispatch](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled), response-time observations and alternative URL identity.
- Lines 302–331 exercise citation selection with a local [Bun stdin fixture](https://bun.com/docs/guides/process/stdin).
- Lines 449–462 verify [additional property handling](https://json-schema.org/understanding-json-schema/reference/object) against the repository conference schema.

## Verification and limits

- Nine regression groups failed before implementation. A tenth exposed extra fields in conference exchanges. All 66 deliberation, conference risk and orchestrator tests passed together.
- Digests establish consistency of the sampled bytes and records. They cannot establish the truth of supplied evidence. Inventory retains its traversal bounds. No live providers were called.
