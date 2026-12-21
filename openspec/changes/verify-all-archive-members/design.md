# Compare source, archive and installed files

The original check required 853 entries. The current Git index, explicit plugin dotfiles
and nested documentation bring that to 1,125. The local pack reported 1,976 regular files
including bundled dependencies. Check all reported paths even when outside the required set.

## Scope and limits

- Use this project's positive file patterns and trailing exclusions. The Git index keeps
  deleted tracked regular files visible. Without Git, retain explicit file and catalog
  requirements. A new npm pattern convention needs its own tests.
- Node glob matching skips implicit dotfiles. Retain explicit hidden configuration entries.
  The six indexed agent links have mode 120000 and npm omits those aliases.
- Use a locally generated tarball with lifecycle scripts disabled. The checks follow extraction.
  They are unsuitable for processing arbitrary untrusted archives.
- Compare bytes and membership. Permissions and timestamps can differ. npm creates executable
  shims at install time, so require the verified members there and allow installer additions.
- Run package commands only after the offline installation matches. A clean temporary
  checkout and isolated fixtures reduce interference. This is a local release check.
  No remote registry publication or fleet change occurs.

## Evidence

Three initial failures reproduced incomplete comparison, unsafe inventory handling and
linked parents. An additional failing test covered omission from the report and tree.
All 15 focused tests passed. In a real disposable npm install, changing one byte of the
Auth0 helper failed verification. Removing it from the report and extracted tree also
failed. Restoring it passed. Confidence is high for the observed npm 11 and Node 24 layout.

## Section review

### bin/check-package-closure.mjs

- Lines 1–13. Resolve the package root relative to the executable. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 14–19. Retain explicit CLI, validation, forge and OAuth dependencies. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 20–22. Keep fixture registry metadata and the controlled consumer together. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-install/).
- Lines 23–27. Derive the release set from manifest patterns and explicit hidden assets. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 28–35. Resolve exports, command entries and hydration modules. [nodejs.org](https://nodejs.org/api/packages.html).
- Lines 36–40. Include the policy checks and hook implementations. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 41–48. Expand loop documents from the declared shared and template directories. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 49–56. Require the supported plugin manifests and route checker. [developers.openai.com](https://developers.openai.com/codex/plugins/).
- Lines 57–71. Resolve instructions and skills using each manifest base. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 72–85. Retain default Claude agent discovery and explicit output styles. [code.claude.com](https://code.claude.com/docs/en/plugins-reference).
- Lines 86–100. Require the canonical skills and their referenced resources. [agentskills.io](https://agentskills.io/specification).
- Lines 101–104. Carry the local discovery index targets into the package. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 105–125. Require the operational, ownership and platform guides used by validators. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 126–138. Keep router evaluation cases with interactive design references. [agentskills.io](https://agentskills.io/specification).
- Lines 139–150. Include PWA guidance and its paired validators and recovery material. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 151–166. Retain pipeline, browser, quality and launch resources. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 167–181. Package the site guidance and its page validation tools together. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 182–193. Keep Python router dependencies beside the command and audit modules. [docs.python.org](https://docs.python.org/3/using/cmdline.html).
- Lines 194–201. Retain provider instructions and local lint entry points. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/scripts/).
- Lines 202–216. Include hidden lint settings, schemas, report templates and their validators. [json-schema.org](https://json-schema.org/understanding-json-schema/reference/object).
- Lines 217–221. Capture the pack contract as structured output with no shell interpolation. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 222–226. Cross-check JSR exports and npm identity. [jsr.io](https://jsr.io/docs/package-configuration).
- Lines 227–239. Include release operations, publishing references and media helpers. [agentskills.io](https://agentskills.io/specification).
- Lines 240–246. Generate a disposable JSON inventory with lifecycle scripts disabled. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 247–250. Require every generated client and companion reference. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/).
- Lines 251–255. Compare extracted bytes and verify the offline installation before CLI use. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-install/).
- Lines 256–267. Run the unpacked index checker and compare each initialized loop document. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 268–272. Set explicit working directories for the packaged subprocesses. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 273–277. Reject missing or invalid fleet counts and distinguish both inventories. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger).
- Lines 278–280. Clean only the package temporary directory even on failure. [nodejs.org](https://nodejs.org/api/fs.html).

### bin/lib/package-inventory.mjs

- Lines 1–6. Use file metadata without following a leaf link. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 7–14. Read tracked paths with NUL delimiters. [git-scm.com](https://git-scm.com/docs/git-ls-files).
- Lines 15–35. Handle platform variants relative to the repository. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 36–44. Verify matching JSR and npm package identity and export names. [jsr.io](https://jsr.io/docs/package-configuration).
- Lines 45–60. Apply explicit publishing exclusions to the catalog. [docs.deno.com](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 61–71. Reject ambiguous components, cache paths and local settings before comparison. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 72–86. Enumerate extracted entries and reject links and special files. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 87–105. Check each parent directory before accepting a regular file. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 106–120. Keep reported, required and extracted inventories distinct. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 121–137. Compare every file and distinguish missing, excluded, changed and unexpected paths. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 138–152. Validate every installed member while tolerating npm shims. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/folders/).
- Lines 153–162. Resolve explicit sources and glob exclusions independently of the pack report. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 163–174. Select tracked regular file modes without losing newline-bearing paths. [git-scm.com](https://git-scm.com/docs/git-ls-files).

### bin/lib/check-installed-hydration.mjs

- Lines 1–13. Prepare the consumer and home under the temporary release directory. [nodejs.org](https://nodejs.org/api/os.html).
- Lines 14–26. Isolate environment state and bound subprocess execution. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/using-npm/config/).
- Lines 27–31. Verify installed contents immediately after offline installation. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/commands/npm-install/).
- Lines 32–45. Require expected outcomes from the QA and source fidelity commands. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 46–55. Check packaged blog command errors and construct the CLI fixture. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 56–65. Compare CLI and wrapper decisions on identical input. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 66–86. Validate hook commands before executing the fixture. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 87–94. Run the metadata and diagnostic checks with isolated settings. [docs.python.org](https://docs.python.org/3/using/cmdline.html).
- Lines 95–109. Require malformed CLI calls to fail with the expected diagnostic. [nodejs.org](https://nodejs.org/api/assert.html).

### tests/package-inventory.test.mjs

- Lines 1–15. Load repository fixtures and package metadata. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 16–32. Match public URLs to the actual exported files. [nodejs.org](https://nodejs.org/api/url.html).
- Lines 33–48. Exercise inconsistent package identities and missing sources. [jsr.io](https://jsr.io/docs/package-configuration).
- Lines 49–58. Check explicit exclusions under included roots. [docs.deno.com](https://docs.deno.com/runtime/reference/cli/publish/).
- Lines 59–73. Use isolated binary fixtures including a newline in a filename. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 74–98. Retain deleted tracked paths and ignore local notes. [git-scm.com](https://git-scm.com/docs/git-ls-files).
- Lines 99–116. Detect equal-size binary substitutions and missing inventory entries. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 117–127. Reject generated Python cache artifacts. [docs.python.org](https://docs.python.org/3/using/cmdline.html).
- Lines 128–143. Check optional members outside the required subset. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 144–172. Reject duplicate, ambiguous and unlisted files without exposing private names. [nodejs.org](https://nodejs.org/api/path.html).
- Lines 173–185. Exercise linked source and archive parents. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 186–199. Allow generated shims while rejecting missing or changed installed members. [docs.npmjs.com](https://docs.npmjs.com/cli/v11/configuring-npm/folders/).
- Lines 200–230. Require selected tracked regular files even after removal from both package inventories. [git-scm.com](https://git-scm.com/docs/git-ls-files).
