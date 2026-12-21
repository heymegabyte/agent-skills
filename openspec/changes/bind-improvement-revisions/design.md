# Require stable revision evidence before finishing review

- Check the original checkout and authority even when no change will run. Existing change IDs are allowed for reviews that propose no work.
- Compare the host snapshot to HEAD and inspect each distinct integrated object in the original history. An annotated tag can peel to an ancestor without being the receipt's required commit.
- Include the exact reviewed commit in the refresh identity. Changing the commit resets the two-review count even when evidence and coverage labels stay the same.
- Preserve legacy payloads by omitting absent revision fields. Once the chain records a revision, later snapshots must continue to supply one.
- The existing improvement phase requires 40-character Git IDs. These checks cover committed history at review time. They neither lock the checkout nor attest uncommitted files.

## Section review

### bin/evidence-gated-orchestrator.ts

- Lines 468–480. Resolve the current commit in the original checkout. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 481–488. Check the actual object type once per integrated commit. [git-scm.com](https://git-scm.com/docs/git-cat-file).
- Lines 489–496. Verify every integrated revision belongs to the reviewed history. [git-scm.com](https://git-scm.com/docs/git-merge-base).
- Lines 733–744. Preserve bounded rounds and independent timestamps. [nodejs.org](https://nodejs.org/api/timers.html).
- Lines 745–755. Keep the optional review receipt bound to its cited evidence. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 756–768. Verify history before recording any round and bind the verified revision. [git-scm.com](https://git-scm.com/docs/git-replace).
- Lines 769–778. Apply new change ID requirements only when the pipeline will dispatch work. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 779–810. Accumulate delivered contracts and receipts for subsequent review. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).

### bin/recursive-improvement.ts

- Lines 1–27. Check score inputs and policy declarations. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 28–34. Review normalization of repeated titles. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize).
- Lines 35–47. Reject unrecognized weight keys and invalid denominators. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn).
- Lines 48–68. Apply confidence and duplicate checks before selecting work. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 69–102. Inspect work limits and bounded iteration. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 103–137. Separate durable candidate and ranked result records. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 138–170. Keep revision optional for historical snapshots. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 171–191. Review canonical state and trace identifiers. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 192–236. Copy nested candidates and policy data into the decision snapshot. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).
- Lines 237–252. Replay the phase against its stored inputs. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 253–269. Inspect persisted phase and initial convergence state. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 270–288. Require increasing instants and preserve revision continuity. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc3339).
- Lines 289–303. Store the revision in both the snapshot and stable refresh identity. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 304–332. Check winner membership and reset stability on evidence or commit changes. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 333–348. Reuse the same evidence comparison when reopening. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 349–364. Rebuild rounds and reopenings from the bound phase. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 365–372. Verify persisted state on save and reload. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 373–390. Review accepted requirement and checklist projection. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/array).

### tests/evidence-gated-orchestrator.test.ts

- Lines 1–44. Use isolated checkouts and automatic cleanup. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 45–97. Inspect scheduler and provider fixtures for observable calls. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 98–111. Check default request domains and research rails. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 112–164. Verify the evidence carried through architecture and dispatch. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 165–183. Check pre-integration review ordering. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 184–208. Retain failed attempts while verifying the terminal result. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 209–249. Check sequential use of one available slot. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 250–272. Check distinct participants on high-risk requests. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 273–279. Exercise missing domains and rail approval. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 280–334. Check conflict and unresolved dissent failures. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 335–350. Exercise absent adapters and incomplete integration. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 351–364. Reject forged receipts and insufficient reviewer diversity. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 365–406. Test invalid summaries and independent topic synthesis. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 407–419. Preserve one implementation owner per change. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 420–448. Check that concurrent reuse work completes before verification. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled).
- Lines 449–486. Verify every compiled change against its contract. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 487–524. Require traceability before launching accepted work. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 525–574. Check live revision matching and valid supplemental work. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 575–610. Check replay of captured proposal files. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 611–661. Reject forged or unavailable architect assignments. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 662–717. Verify reuse observations are captured after integration. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled).
- Lines 718–731. Reject missing proposal writers before dispatch. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 732–755. Check materialized OpenSpec source identity. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 756–808. Exercise isolated Git work and approved model drafts. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 809–845. Require reviewer sessions and retain negative verdicts. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 846–902. Check accepted evidence from an independent second change. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 903–950. Exercise a same-run supplemental change and failed integration. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 951–1000. Check host launcher and provider boundaries. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 1001–1016. Reject mutation of accepted evidence through verification inputs. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).
- Lines 1017–1042. Reject malformed provider identities before parsing. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 1043–1061. Create isolated Git history with fixture-local identity. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 1062–1082. Reject stale commits, changed authority and inconsistent refresh revisions. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 1083–1095. Check that replacement ancestry is visible only in the control command. [git-scm.com](https://git-scm.com/docs/git-replace).
- Lines 1096–1107. Verify that a new commit needs two independent observations. [git-scm.com](https://git-scm.com/docs/git-commit-tree).

### tests/recursive-improvement-phase.test.ts

- Lines 1–33. Load candidate and convergence fixtures. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 34–55. Test persisted rankings and mutation detection. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 56–87. Inspect the accepted delivery trace and authority requirements. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 88–132. Check stable reviews, changed evidence and reopening persistence. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
- Lines 133–169. Test host assessment and provider receipt isolation. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).
- Lines 170–195. Check distinct trace identifiers, evidence and winners. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 196–229. Recompute outer state and detect inconsistent nested evidence. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 230–246. Check prior fingerprint isolation. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 247–257. Reject invalid calendar dates. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc3339).
- Lines 258–274. Compare the historical state digest, reject dropped revisions and replay a changed revision after completion. [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing).
