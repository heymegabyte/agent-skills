# Estate binding evidence

## Decision

The fleet bootstrap owns v2 manifest defaults. Reuse its serializer and leave existing v2 files untouched. A receipt counts successful local bindings only. Missing dependencies and runtime usage require separate verification. An index plus a blog package leaves integration unknown. No external registration or module merge runs here.

## Section research

The shared fleet file review covers its exported generator. The estate command and regression test are covered in full.

### bin/estate-theme-tools-converge.ts

- Lines 1–13. Run native TypeScript and import the shared v2 builder directly. [TypeScript](https://nodejs.org/api/typescript.html).
- Lines 14–21. Keep source exports on each contribution proposal. [Modules](https://www.typescriptlang.org/docs/handbook/2/modules.html).
- Lines 22–31. Expose unknown blog integration separately from local index presence. [Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 32–48. Distinguish failed repositories and snapshots from observed bindings. [Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html).
- Lines 49–55. Retain the five scoped core packages. [Scopes](https://docs.npmjs.com/cli/v11/using-npm/scope).
- Lines 56–71. List capability packages independently from application dependencies. [Packages](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 72–82. Keep the remaining utility packages in the canonical inventory. [Scopes](https://docs.npmjs.com/cli/v11/using-npm/scope).
- Lines 83–100. Treat trace delivery as a proposed extraction with no live delivery observation. [Observability](https://langfuse.com/docs/observability/overview).
- Lines 101–111. Watchdog metadata cannot establish database health. [Monitoring](https://www.postgresql.org/docs/current/monitoring.html).
- Lines 112–124. Planning exports describe a candidate module without asserting available credit. [Modules](https://www.typescriptlang.org/docs/handbook/2/modules.html).
- Lines 125–137. Record color-space intent independently of any rendered UI. [OKLCH](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklch).
- Lines 138–153. Describe the sandbox interface without claiming an active deployment. [Sandboxes](https://developers.cloudflare.com/sandbox/).
- Lines 154–164. Resolve known local roots only when an explicit root was omitted. [Paths](https://nodejs.org/api/path.html).
- Lines 165–175. Initialize default consumer packages and normalize the project label. [Scopes](https://docs.npmjs.com/cli/v11/using-npm/scope).
- Lines 176–184. Treat agent, search and mail name matches as hints only. [String matching](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/includes).
- Lines 185–193. Use independent matching for billing, media and documentation consumers. [String matching](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/includes).
- Lines 194–202. Recognize trust prefixes and deduplicate the canonical selection. [Sets](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 203–211. Read regular JSON files and reject mismatched projects and unknown schema revisions. [JSON parsing](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse).
- Lines 212–221. Write a separate sibling file before renaming and cleaning up. [Filesystem](https://nodejs.org/api/fs.html).
- Lines 222–228. Narrow package lists before consuming or extending entries. [Arrays](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/isArray).
- Lines 229–242. Combine the shared v2 defaults with existing project fields and distinct packages. [Sets](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set).
- Lines 243–255. Read back the binding, verify UI membership and distinguish local blog files from adoption. [Filesystem](https://nodejs.org/api/fs.html).
- Lines 256–265. Sort direct non-hidden directories and initialize independent result lists. [Filesystem](https://nodejs.org/api/fs.html).
- Lines 266–275. Recognize checkout and worktree markers and preserve sibling results on failure. [Git layout](https://git-scm.com/docs/gitrepository-layout).
- Lines 276–284. Report only actions performed locally and keep proposed transfers distinct. [Modules](https://www.typescriptlang.org/docs/handbook/2/modules.html).
- Lines 285–297. Publish a snapshot only to a local directory and surface publication failures. [Filesystem](https://nodejs.org/api/fs.html).
- Lines 298–304. Parse the optional root at the module entry point and signal failure after output. [ES modules](https://nodejs.org/api/esm.html).

### bin/fleet-55-repo-multi-axis-converger.ts

- Lines 187–194. Export the existing serializer so estate installation shares one manifest builder. [Modules](https://www.typescriptlang.org/docs/handbook/2/modules.html).
- Lines 195–223. Build package tiers once from the established scoped identities. [Scopes](https://docs.npmjs.com/cli/v11/using-npm/scope).
- Lines 224–252. Select runtime package sets for link and control-plane consumers. [Packages](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 253–274. Keep media and developer platform choices separate. [Packages](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 275–292. Preserve the current manifest version, project identity, adapter path and color tokens. [OKLCH](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/color_value/oklch).
- Lines 293–322. Keep declared component routes separate from actual runtime bindings. [Modules](https://www.typescriptlang.org/docs/handbook/2/modules.html).
- Lines 323–337. Use the shared editorial and voice defaults as configuration only. [Packages](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 338–362. Carry the existing telemetry and edge declarations without claiming live operation. [Observability](https://langfuse.com/docs/observability/overview).
- Lines 363–373. Serialize a stable formatted document for the caller to merge. [Serialization](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify).

### tests/estate-theme-results.test.ts

- Lines 1–10. Resolve the executable relative to the test module. [ES modules](https://nodejs.org/api/esm.html).
- Lines 11–20. Allocate temporary repositories and register fixture teardown. [Test runner](https://nodejs.org/api/test.html).
- Lines 21–32. Launch a bounded subprocess with an isolated working directory and check its exit status. [Subprocesses](https://nodejs.org/api/child_process.html).
- Lines 33–41. An unrelated directory must remain untouched and cannot establish success. [Git layout](https://git-scm.com/docs/gitrepository-layout).
- Lines 42–51. Create a customized v2 project and real index and snapshot fixtures. [Filesystem](https://nodejs.org/api/fs.html).
- Lines 52–64. Compare persisted receipt, package list, project count and contribution counts independently. [Assertions](https://nodejs.org/api/assert.html).
- Lines 65–72. Place malformed, mismatched and linked manifests alongside healthy fixtures. [Filesystem](https://nodejs.org/api/fs.html).
- Lines 73–85. Check exact failures, preserved data, migrated packages and repeat-run stability. [Assertions](https://nodejs.org/api/assert.html).
