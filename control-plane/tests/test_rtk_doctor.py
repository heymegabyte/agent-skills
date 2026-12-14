"""Isolated profile and prompt evidence checks for the RTK doctor."""

import contextlib
import io
import json
from pathlib import Path
import runpy
import shlex
import sys
import tempfile
import unittest
from unittest.mock import patch


CONTROL = Path(__file__).resolve().parents[1]
with patch.object(sys, "path", [str(CONTROL), *sys.path]):
    doctor = runpy.run_path(str(CONTROL / "rtk-doctor.py"))


class DoctorEvidence(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        home = patch.object(Path, "home", return_value=self.root)
        home.start()
        self.addCleanup(home.stop)
        self.profile = self.root / "opencode.jsonc"
        self.adapter = (CONTROL / "rtk-opencode.mjs").as_uri()
        self.executable = self.root / "fixture"
        self.executable.touch(mode=0o700)

    def resolve(self, payload):
        self.executable.write_text("#!/bin/sh\ncat <<'JSON'\n" + payload + "\nJSON\n")
        return doctor["inspect_opencode_runtime"](str(self.executable))

    def test_validate_all_plugin_entries(self):
        for entry in ([self.adapter], [self.adapter, None], [self.adapter, {}, {}], [None, {}], 42):
            with self.subTest(entry=entry):
                data = json.dumps({"plugin": [self.adapter, entry]})
                self.profile.write_text(data)
                self.assertEqual(doctor["inspect_opencode"](self.profile)["state"], "degraded")
                self.assertEqual(self.resolve(data)["state"], "unavailable")
        valid = json.dumps({"plugin": [[self.adapter, {"label": "private"}]]})
        self.profile.write_text(valid)
        self.assertEqual(doctor["inspect_opencode"](self.profile)["state"], "configured")
        self.assertTrue(self.resolve(valid)["rtk_plugin_referenced"])

    def test_plural_plugin_directives(self):
        for invalid in ({"package": 1}, {"package": "foo", "options": 2}, ["foo", {}]):
            with self.subTest(invalid=invalid):
                self.assertEqual(self.resolve(json.dumps({"plugins": [invalid]}))["state"], "unavailable")
        active = self.root / "plugins/emdash-rtk-profile.js"
        active.parent.mkdir()
        target = self.root / ".local/share/emdash-rtk-opencode-profile" / ("b" * 40) / "rtk-opencode-profile.mjs"
        target.parent.mkdir(parents=True)
        target.touch()
        active.write_text(f'export {{ default }} from "{target.as_uri()}";\n')
        for items, state in ((["-emdash-rtk-profile"], "degraded"),
                             (["-emdash-rtk-profile", "emdash-rtk-profile"], "configured")):
            self.profile.write_text(json.dumps({"plugins": items}))
            self.assertEqual(doctor["inspect_opencode"](self.profile)["state"], state)

    def test_gateway_paths_require_an_array(self):
        runtime = self.root / ".local/share/emdash-rtk-openclaw" / ("c" * 40)
        plugin = str(runtime / "control-plane/openclaw-fleet")
        environ = self.root / "environment"
        environ.write_bytes(f"EMDASH_RTK_RUNTIME_ROOT={runtime}\0".encode())
        for paths, expected in (({plugin: True}, "unavailable"), ([plugin], "aligned")):
            with self.subTest(paths=paths):
                self.profile.write_text(json.dumps({"plugins": {"load": {"paths": paths}}}))
                self.assertEqual(doctor["inspect_openclaw"](self.profile, environ)["state"], expected)

    def test_required_declaration_preserves_sibling_receipt(self):
        settings = self.root / "settings.json"
        settings.write_text('{"disableAllHooks": true}')
        self.profile.write_text(json.dumps({"plugin": [self.adapter]}))
        output = io.StringIO()
        args = ["doctor", "--opencode-config", str(self.profile), "--claude-settings",
                str(settings), "--require-declarations"]
        binary = {"path": str(self.executable.resolve()), "state": "installed"}
        with patch.dict(doctor["main"].__globals__, {"inspect_binary": lambda *_: binary}), \
                patch.object(sys, "argv", args), contextlib.redirect_stdout(output):
            self.assertEqual(doctor["main"](), 1)
        report = json.loads(output.getvalue())
        self.assertEqual(report["opencode"]["state"], "configured")
        self.assertEqual(report["claude"]["state"], "degraded")

    def test_bad_json_is_isolated(self):
        for data in ('{"plugin": [], "plugin": []}', '{"opt": NaN}', "[" * 4000 + "]" * 4000):
            with self.subTest(prefix=data[:10]):
                self.profile.write_text(data)
                self.assertEqual(doctor["inspect_opencode"](self.profile)["state"], "degraded")
                self.assertEqual(doctor["inspect_claude"](self.profile, None)["state"], "degraded")
                self.assertEqual(self.resolve(data)["state"], "unavailable")

    def test_disabled_and_ambiguous_claude_hooks(self):
        target = self.root / ".local/share/emdash-rtk-claude-profile" / ("a" * 40) / "rtk-claude.py"
        target.parent.mkdir(parents=True)
        target.touch()
        binary = str(self.executable.resolve())
        command = shlex.join([binary, str(target), "--rtk", binary, "--store-root", str(self.root)])
        hook = {"type": "command", "command": command}
        for disabled, hooks, state in ((True, [hook], "degraded"), (False, [hook, hook], "degraded"),
                                       (False, [hook], "configured")):
            with self.subTest(disabled=disabled, size=len(hooks)):
                self.profile.write_text(json.dumps({"disableAllHooks": disabled, "hooks": {
                    "PostToolUse": [{"matcher": "Bash", "hooks": hooks}],
                }}))
                self.assertEqual(doctor["inspect_claude"](self.profile, binary)["state"], state)

    def test_startup_requires_rendered_input(self):
        marker = "EMDASH_RTK_DOCTOR_PROMPT"
        content = [{"type": "input_text", "text": marker}]
        for data, expected in (
            ([{"type": "message", "role": "user", "content": content}], "rendered"),
            ([{"type": "message", "role": "developer", "content": content}], "unavailable"),
            ([{"metadata": marker}], "unavailable"), ([marker + " private"], "unavailable"),
            ([marker], "rendered"),
        ):
            with self.subTest(data=data):
                payload = json.dumps(data).replace("_", "\\u005f") if expected == "rendered" else json.dumps(data)
                self.executable.write_text("#!/bin/sh\ncat <<'JSON'\n" + payload + "\nJSON\n")
                result = doctor["inspect_codex_prompt"](str(self.executable))
                self.assertEqual(result["state"], expected)
                self.assertNotIn(marker, json.dumps(result))

    def test_empty_selection_is_an_error(self):
        for option in ("--gemini-model", "--codex-runtime", "--opencode-runtime", "--opencode-root-session"):
            with self.subTest(option=option), patch.object(sys, "argv", ["doctor", option, ""]), \
                    contextlib.redirect_stderr(io.StringIO()), contextlib.redirect_stdout(io.StringIO()):
                with self.assertRaises(SystemExit) as error:
                    doctor["main"]()
                self.assertEqual(error.exception.code, 2)


if __name__ == "__main__":
    unittest.main()
