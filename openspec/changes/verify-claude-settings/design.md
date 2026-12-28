# Claude workspace feedback

## Decision

Use the client workspace with the command directory as fallback. Keep the existing four-hour window and count only unstaged tracked paths. Remove the custom completion command so the native matcher can consider the entire workspace.

## Section research

### settings.json

- Lines 1–18. The sample grants broad tool access. Retain the user's existing allow list. [Permissions](https://code.claude.com/docs/en/permissions).
- Lines 19–31. Denials, mode and extra directories remain local policy. No installation changes. [Scope](https://code.claude.com/docs/en/settings).
- Lines 32–51. The shell matcher covers selected Bash calls. It cannot justify a promise that every edit gets model review. [Hook matching](https://code.claude.com/docs/en/hooks).
- Lines 52–63. The snapshot command precedes compaction. No matching restore hook appears in the file. [Compaction events](https://code.claude.com/docs/en/hooks#precompact).
- Lines 64–75. Setup initializes relative directories on explicit setup events. [Setup](https://code.claude.com/docs/en/hooks#setup).
- Lines 76–87. Prompt hydration remains conditional on the local helper installation. [Prompt submission](https://code.claude.com/docs/en/hooks#userpromptsubmit).
- Lines 88–97. Marketplace toggles do not establish installed plugin counts. [Plugins](https://code.claude.com/docs/en/plugins).
- Lines 98–108. Environment values express tuning preferences. Avoid presenting a concurrency setting as measured throughput. [Environment](https://code.claude.com/docs/en/env-vars).
- Lines 109–117. Command exclusions and network access depend on host support. Preserve local choices. [Sandbox](https://code.claude.com/docs/en/sandboxing).
- Lines 118–127. The filesystem lists contain machine paths. This review leaves them scoped to the example. [Filesystem](https://code.claude.com/docs/en/sandboxing).
- Lines 128–140. Linked build directories can share state. The test uses independent temporary folders. [Worktrees](https://code.claude.com/docs/en/settings-reference).
- Lines 141–153. Sparse checkout patterns constrain checkout content independently of path suggestions. [Worktree settings](https://code.claude.com/docs/en/settings-reference).
- Lines 154–157. Commit and pull request attribution remain user-supplied strings. [Attribution](https://code.claude.com/docs/en/settings-reference#attribution).
- Lines 158–165. Preserve language, update and plan preferences across client versions. [Settings](https://code.claude.com/docs/en/settings-reference).
- Lines 166–176. Consent and display preferences remain unchanged. Managed policy takes precedence. [Precedence](https://code.claude.com/docs/en/settings).
- Lines 177–178. Run the command in the current workspace from stdin. [Status input](https://code.claude.com/docs/en/statusline).
- Lines 179–181. Fall back to the short revision for detached HEAD. Count commits with [rev-list](https://git-scm.com/docs/git-rev-list) and changed paths with [diff](https://git-scm.com/docs/git-diff).
- Lines 182–194. Spinner verbs append to client defaults. [Spinner settings](https://code.claude.com/docs/en/settings-reference).
- Lines 195–205. Correct the editor shortcut and remove promises about restoration, capacity and automatic review. [Keyboard controls](https://code.claude.com/docs/en/interactive-mode).
- Lines 206–210. Both voice preferences remain disabled. [Voice settings](https://code.claude.com/docs/en/settings-reference#voiceenabled).
- Lines 211–219. Keep the machine profile unchanged. Drop the adjacent query-blind completion override so built-in lookup applies. [File suggestions](https://code.claude.com/docs/en/settings-reference#filesuggestion).
- Lines 220–227. Environment descriptions are context for auto mode. [Auto mode](https://code.claude.com/docs/en/auto-mode-config).
- Lines 228–239. Preserve existing policy examples without expanding access. [Classifier configuration](https://code.claude.com/docs/en/auto-mode-config).
- Lines 240–245. Soft denials are distinct from fixed tool rules. [Permissions](https://code.claude.com/docs/en/permissions).

### tests/claude-settings.test.mjs

- Lines 1–8. Read the actual sample relative to the test module. [Filesystem](https://nodejs.org/api/fs.html).
- Lines 9–22. Isolate Git configuration and clean temporary directories after each test. [Child processes](https://nodejs.org/api/child_process.html).
- Lines 23–38. Exercise changed working directories, commit counts, spaces and detached state in real Git fixtures. [Branches](https://git-scm.com/docs/git-branch).
- Lines 39–44. Verify the neutral display outside a checkout. [Test runner](https://nodejs.org/api/test.html).
- Lines 45–50. Lock in native completion and accurate shortcut guidance. [Interactive mode](https://code.claude.com/docs/en/interactive-mode).
