# Single-turn provider isolation

## Evidence and migration

- The plugin registers cli.mjs. The TypeScript source generates that file. The standalone Python entry point also runs in copied packages. Test all three against the same fake executables.
- Installed agy 1.6.1 supports stream-json input. Send one user message and close stdin. Stateful updates require a result. Retain the legacy stateless delta format and complete-response precedence.
- Launcher clients must provide Paperclip variables and any required key in the executor environment. Prompt assignments and paths remain plain task text. The launchers no longer search unrelated workspaces for a key.
- Supply the intended workspace and a readable policy file. CLI arguments must use the supported backend flags. Keep the existing private policy snapshot and provider-specific policy delivery.
- The Python adapter limits provider stdout to 16 MiB, stderr to 1 MiB, each record to 2 MiB, and the final reply to 1 MiB. The local event ceiling is 100,000. A selector drains both output pipes while delivering stdin.
- Tool starts, incomplete streams and timeouts can leave partial work. Stop automatic replay on those boundaries. A provider can still perform unreported activity. This check cannot establish exactly-once execution.
- Python and Node use isolated homes in the regression suite. No model account was exercised. Tests cover a long prompt, malformed replies, concurrent pipe pressure, provider failure and child shutdown.
- The private Node failure trace retains a provider error excerpt of up to 160 characters for compatibility. The telemetry tests require it to stay out of exported observations.
- The audit compares unchanged Node ranges byte for byte with the cited review at e074dcc2. The following ranges replace the changed sections. Line numbers match across the source and generated plugin.

## Section review

### control-plane/openclaw-fleet/cli.py

- Lines 1–38. Map independent provider routes and cap each stream. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 39–53. Distinguish high-priority OpenSpec markers from routine keywords. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 54–69. Keep bounded broker lookup outside command arguments. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 70–85. Recognize frontier requirements before routine scheduling. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 86–96. Use machine-readable Codex execution with stdin. [developers.openai.com](https://developers.openai.com/codex/noninteractive/).
- Lines 97–123. Do not substitute a direct provider key for gateway authentication. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 124–142. Append the requested Claude policy file. [code.claude.com](https://code.claude.com/docs/en/cli-reference).
- Lines 143–163. Retain headless Claude output on the existing routed variants. [code.claude.com](https://code.claude.com/docs/en/headless).
- Lines 164–175. Keep Antigravity model pins and stream output. [antigravity.google](https://antigravity.google/docs/cli/reference/).
- Lines 176–188. Select OpenCode model and JSON format through the existing wrapper. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 189–193. Create files exclusively with mode 0600. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 194–206. Monitor writable input and both readable streams together. [docs.python.org](https://docs.python.org/3/library/selectors.html).
- Lines 207–222. Bound pipe writes and handle early child closure. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 223–243. Limit retained output and drain diagnostics under one monotonic deadline. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 244–261. Clear narration at action boundaries. [developers.openai.com](https://developers.openai.com/codex/noninteractive/).
- Lines 262–281. Accumulate deltas without inserting separators or losing whitespace. [docs.python.org](https://docs.python.org/3/library/io.html).
- Lines 282–304. Reject excessive or malformed JSON events without retry. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 305–324. Track stateful updates and preserve explicit conversation identity. [antigravity.google](https://antigravity.google/docs/cli/headless/).
- Lines 325–332. Treat started and completed actions as potential side effects. [developers.openai.com](https://developers.openai.com/codex/noninteractive/).
- Lines 333–348. Keep finite numeric usage and generic error categories. [docs.python.org](https://docs.python.org/3/library/math.html).
- Lines 349–382. Check unsuccessful statuses and prefer complete response objects. [antigravity.google](https://antigravity.google/docs/cli/headless/).
- Lines 383–399. Track assistant text and tool blocks separately. [code.claude.com](https://code.claude.com/docs/en/headless).
- Lines 400–410. Parse OpenCode text and reject incomplete stateful turns. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 411–443. Validate selected aliases and explicit policy inputs. [docs.python.org](https://docs.python.org/3/library/argparse.html).
- Lines 444–475. Remove inherited workflow control paths and billing keys. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands).
- Lines 476–499. Constrain initial fleet context to the configured workspace and log roots. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 500–518. Resolve the installed wrapper and require an existing checkout. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 519–558. Order local candidates and deduplicate bounded fallback attempts. [opencode.ai](https://opencode.ai/docs/cli/).
- Lines 559–573. Snapshot policy privately before launching any child. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 574–599. Terminate the child process group and bound its final wait. [docs.python.org](https://docs.python.org/3/library/signal.html).
- Lines 600–623. Encode one Antigravity user event on stdin. [antigravity.google](https://antigravity.google/docs/cli/headless/).
- Lines 624–648. Honor remaining deadlines and clean up the provider group. [docs.python.org](https://docs.python.org/3/library/time.html).
- Lines 649–677. Accept only successful post-action replies and stop unsafe retry. [developers.openai.com](https://developers.openai.com/codex/noninteractive/).
- Lines 678–694. Preserve timeout attribution and query the adapter checkout revision. [git-scm.com](https://git-scm.com/docs/git-rev-parse).
- Lines 695–720. Record the adapter digest in an exclusive trace. [docs.python.org](https://docs.python.org/3/library/hashlib.html).
- Lines 721–735. Emit one response envelope only after successful execution. [docs.python.org](https://docs.python.org/3/library/json.html).

### control-plane/openclaw-fleet/cli.ts

- Lines 1–32. Keep the captured executable aligned with the native Node entry point. [nodejs.org](https://nodejs.org/api/module.html).
- Lines 58–89. Give recognized architecture work priority over timer and routine hints. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 161–216. Remove workflow control paths and provider billing overrides from child environments. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands).
- Lines 912–960. Keep direct DeepSeek and LiteLLM key selection separate. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 1049–1088. Maintain distinct byte and event limits while accumulating reply fragments. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 1150–1164. Track unfinished Antigravity steps and treat unknown steps conservatively. [antigravity.google](https://antigravity.google/docs/cli/headless/).
- Lines 1195–1220. Use generic API diagnostics and numeric usage fields. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 1221–1262. Keep a bounded error result excerpt private and reject unsuccessful responses. [code.claude.com](https://code.claude.com/docs/en/headless).
- Lines 1289–1324. Reject unfinished stateful messages without replay. [antigravity.google](https://antigravity.google/docs/cli/headless/).
- Lines 1437–1478. Reject unknown flags and missing or unreadable policy files before launching providers. [nodejs.org](https://nodejs.org/api/process.html).
- Lines 1479–1507. Take Paperclip identity, endpoint and credentials only from the executor environment. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 1508–1551. Check the initial fleet frame, resolve workspace paths and reject linked log ancestors. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 1644–1669. Create an exclusive private policy snapshot and require a real working directory. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 1788–1814. Transmit Gemini input as a single user event for every prompt size. [antigravity.google](https://antigravity.google/docs/cli/headless/).
- Lines 1863–1903. Use the selected working directory and suppress retries after incomplete output. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 2097–2126. Create the trace with owner-only access before writing any bytes. [nodejs.org](https://nodejs.org/api/fs.html).

### control-plane/openclaw-fleet/cli.mjs

- Lines 1–32. Keep the captured executable aligned with the native Node entry point. [nodejs.org](https://nodejs.org/api/module.html).
- Lines 58–89. Give recognized architecture work priority over timer and routine hints. [docs.python.org](https://docs.python.org/3/library/re.html).
- Lines 161–216. Remove workflow control paths and provider billing overrides from child environments. [docs.github.com](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands).
- Lines 912–960. Keep direct DeepSeek and LiteLLM key selection separate. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 1049–1088. Maintain distinct byte and event limits while accumulating reply fragments. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 1150–1164. Track unfinished Antigravity steps and treat unknown steps conservatively. [antigravity.google](https://antigravity.google/docs/cli/headless/).
- Lines 1195–1220. Use generic API diagnostics and numeric usage fields. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 1221–1262. Keep a bounded error result excerpt private and reject unsuccessful responses. [code.claude.com](https://code.claude.com/docs/en/headless).
- Lines 1289–1324. Reject unfinished stateful messages without replay. [antigravity.google](https://antigravity.google/docs/cli/headless/).
- Lines 1437–1478. Reject unknown flags and missing or unreadable policy files before launching providers. [nodejs.org](https://nodejs.org/api/process.html).
- Lines 1479–1507. Take Paperclip identity, endpoint and credentials only from the executor environment. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html).
- Lines 1508–1551. Check the initial fleet frame, resolve workspace paths and reject linked log ancestors. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 1644–1669. Create an exclusive private policy snapshot and require a real working directory. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 1788–1814. Transmit Gemini input as a single user event for every prompt size. [antigravity.google](https://antigravity.google/docs/cli/headless/).
- Lines 1863–1903. Use the selected working directory and suppress retries after incomplete output. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 2097–2126. Create the trace with owner-only access before writing any bytes. [nodejs.org](https://nodejs.org/api/fs.html).

### tests/fleet-replies.test.mjs

- Lines 1–19. Verify line-preserving type stripping against the packaged JavaScript. [nodejs.org](https://nodejs.org/api/module.html).
- Lines 20–37. Inspect synthetic Gemini stdin, prompt privacy and executor identity. [antigravity.google](https://antigravity.google/docs/cli/headless/).
- Lines 38–55. Exercise deltas, unfinished steps, excessive records and output pressure. [nodejs.org](https://nodejs.org/api/buffer.html).
- Lines 56–73. Separate invalid and incomplete tool activity from a verified final response. [developers.openai.com](https://developers.openai.com/codex/noninteractive/).
- Lines 74–92. Launch each implementation against isolated executables. [nodejs.org](https://nodejs.org/api/child_process.html).
- Lines 93–109. Assert one attempt after uncertain activity and bounded retained diagnostics. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 110–131. Exercise both sides of the old prompt length threshold and verify no prompt file remains. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 132–147. Refuse missing working directories and incomplete policy options before launch. [nodejs.org](https://nodejs.org/api/child_process.html).
