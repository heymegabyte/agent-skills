# Preserve owner settings on host setup

The bootstrap entry point still runs as the current Linux user. The installer reads strict UTF-8 JSON objects and prepares all managed JSON updates before applying them. Existing OpenCode JSONC stays owner-managed. A JSON5-only OpenClaw file must be converted or managed separately. The installer does not attempt a lossy conversion.

- Treat the first pre-fleet OpenClaw backup as a recovery point. Save the original bytes before the first modification and retain them across subsequent runs.
- Reject linked managed configuration files and linked settings directories. Use a private sibling file, exclusive creation for new targets and atomic replacement for existing files.
- Assume a trusted checkout and a single setup process. Each file is published independently. An I/O failure can leave earlier files updated. The read check cannot prevent concurrent directory swaps.
- Preserve existing client guidance, systemd units and explicit provider choices. Keep the local loopback gateway policy. Use LiteLLM defaults for new OpenCode profiles and keep direct DeepSeek as a separate fallback.
- Test fixture homes contain no real credentials. A local OpenCode 1.19.4 configuration inspection confirmed model names, separate endpoints and key masking. No real login, inference, systemd activation or gateway launch was tested.

## Section review

### control-plane/configure-host.py

- Lines 1–16. Move execution behind the entry point and resolve the host paths at runtime. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 17–26. Reject linked and nonregular managed files before reading. [docs.python.org](https://docs.python.org/3/library/stat.html).
- Lines 27–36. Compare the current bytes before updating and keep unchanged files in place. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 37–50. Use same-directory private staging with failure cleanup. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 51–65. Reject duplicate keys, malformed JSON and non-object roots. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 66–77. Serialize strict JSON and fill missing nested defaults without discarding owner keys. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 78–85. Preserve discovery order and append missing names once. [docs.openclaw.ai](https://docs.openclaw.ai/tools/skills).
- Lines 86–91. Generate a fresh token only for missing gateway authentication. [docs.python.org](https://docs.python.org/3/library/secrets.html).
- Lines 92–104. Keep model options and configured fallbacks. [docs.openclaw.ai](https://docs.openclaw.ai/gateway/configuration-reference).
- Lines 105–125. Merge legacy settings into existing entries and retain explicit tool restrictions. [docs.openclaw.ai](https://docs.openclaw.ai/gateway/configuration).
- Lines 126–134. Keep the existing plugin entry and ordered skill roots. [docs.openclaw.ai](https://docs.openclaw.ai/tools/skills).
- Lines 135–149. Define the LiteLLM provider using the installed OpenCode adapter. [raw.githubusercontent.com](https://raw.githubusercontent.com/anomalyco/opencode/v1.19.4/packages/opencode/src/provider/provider.ts).
- Lines 150–159. Use a separate environment reference for direct DeepSeek. [opencode.ai](https://opencode.ai/docs/providers/).
- Lines 160–164. Create owner-editable files only when absent. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 165–184. Check configuration directories and validate machine identity before writes. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 185–212. Preserve existing router accounts and add absent disabled profiles. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 213–225. Keep gateway credentials and the first backup private. [docs.openclaw.ai](https://docs.openclaw.ai/gateway/security).
- Lines 226–232. Avoid creating JSON defaults that compete with an existing JSONC file. [opencode.ai](https://opencode.ai/docs/config/).
- Lines 233–237. Publish only after parsing and preparing all managed JSON inputs. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 238–256. Respect owner guidance and reuse shared skill synchronization. [docs.openclaw.ai](https://docs.openclaw.ai/tools/skills).
- Lines 257–279. Preserve installed commands and secret helpers. [docs.python.org](https://docs.python.org/3/library/shutil.html).
- Lines 280–303. Keep an existing user service and quote the UI script argument on new installations. [www.freedesktop.org](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html).
- Lines 304–315. Generate a one-shot synchronization unit with a private umask. [www.freedesktop.org](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html).
- Lines 316–332. Check the monotonic boot and active intervals separately from calendar scheduling. [www.freedesktop.org](https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html).
- Lines 333–341. Set a private process umask and suppress configuration contents on errors. [docs.python.org](https://docs.python.org/3/library/os.html).

### tests/configure-host.test.py

- Lines 1–42. Create a temporary home and copy only required bootstrap sources. [docs.python.org](https://docs.python.org/3/library/tempfile.html).
- Lines 43–65. Run setup under a minimal environment with a permissive starting umask. [docs.python.org](https://docs.python.org/3/library/subprocess.html).
- Lines 66–99. Compare byte contents, permissions and modification times across hash seeds. [docs.python.org](https://docs.python.org/3/library/unittest.html).
- Lines 100–110. Assert fresh model routing and separate credential references. [opencode.ai](https://opencode.ai/docs/models/).
- Lines 111–117. Keep owner JSONC unchanged. [opencode.ai](https://opencode.ai/docs/config/).
- Lines 118–125. Exercise malformed input discovered after other files were read. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 126–140. Check linked gateway, backup and provider destinations. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 141–148. Reject a linked gateway directory before creating host state. [docs.python.org](https://docs.python.org/3/library/pathlib.html).
- Lines 149–156. Exercise malformed collection shapes and duplicate keys. [docs.python.org](https://docs.python.org/3/library/json.html).
- Lines 157–166. Inject replacement failure and verify cleanup of the staging file. [docs.python.org](https://docs.python.org/3/library/os.html).
- Lines 167–195. Check preserved commands, units and legacy entry migration. [docs.python.org](https://docs.python.org/3/library/unittest.html).
