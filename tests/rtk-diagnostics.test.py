"""Regression checks for local RTK evidence and profile boundaries."""

import hashlib
import json
import os
import runpy
import shlex
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "control-plane/rtk-doctor.py"
sys.path.insert(0, str(SCRIPT.parent))
doctor = runpy.run_path(str(SCRIPT))


class Diagnostics(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory())).resolve()
        self.enterContext(patch.dict(os.environ, {"HOME": str(self.root), "PATH": os.defpath}, clear=True))

    def test_blank_cli_paths_are_usage_errors(self):
        for key in ("--cache", "--archive", "--recovery-root", "--filter-project", "--opencode-config"):
            result = subprocess.run([sys.executable, SCRIPT, key, ""], cwd=self.root, capture_output=True, timeout=5)
            self.assertEqual(result.returncode, 2, key)
            self.assertFalse(result.stdout)

    def test_named_pipe_profile_cannot_wait_for_a_writer(self):
        config = self.root / "opencode.json"
        os.mkfifo(config)
        result = subprocess.run([sys.executable, SCRIPT, "--opencode-config", config], capture_output=True, timeout=3)
        self.assertEqual(json.loads(result.stdout)["opencode"]["state"], "degraded")

    def test_filter_trust_is_unique_and_current(self):
        source = self.root / ".rtk/filters.toml"
        source.parent.mkdir()
        source.write_bytes(b"original")
        digest = hashlib.sha256(source.read_bytes()).hexdigest()
        entry = f"  {source} (trusted today)\n    sha256:{digest}\n"
        for duplicate in (True, False):

            def listing(*args, duplicate=duplicate, **kwargs):
                if not duplicate:
                    source.write_bytes(b"changed")
                text = "Trusted filters:\n" + entry * (2 if duplicate else 1)
                return subprocess.CompletedProcess([], 0, text.encode())

            with patch("subprocess.run", side_effect=listing):
                report = doctor["inspect_filter_trust"](self.root, "rtk")
                self.assertEqual(report["state"], "degraded")
        source.unlink()
        source.symlink_to(self.root / "missing")
        self.assertEqual(doctor["inspect_filter_trust"](self.root, "rtk")["state"], "degraded")

    def test_gateway_honors_explicit_plugin_exclusions(self):
        config = self.root / "gateway.json"
        environ = self.root / "environ"
        runtime = self.root / ".local/share/emdash-rtk-openclaw" / ("a" * 40)
        environ.write_bytes(b"EMDASH_RTK_RUNTIME_ROOT=" + os.fsencode(runtime) + b"\0")
        load = {"paths": [str(runtime / "control-plane/openclaw-fleet")]}
        for setting in (
            {"enabled": False},
            {"entries": {"fleet-cli": {"enabled": False}}},
            {"deny": ["fleet-cli"]},
            {"allow": ["other"]},
        ):
            config.write_text(json.dumps({"plugins": {"load": load, **setting}}))
            self.assertNotEqual(doctor["inspect_openclaw"](config, environ)["state"], "aligned")

    def test_manifest_lookup_requires_positive_absence(self):
        reader = doctor["context_bundle_files"]
        with self.assertRaises(ValueError):
            reader("f" * 40)

    def test_foreign_git_environment_cannot_redirect_inspection(self):
        revision = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
        with patch.dict(os.environ, {"GIT_DIR": str(self.root / "missing")}):
            self.assertIn("bin/workflow-fallback.py", doctor["context_bundle_files"](revision))

    def test_symlinked_bundle_root_is_not_verified(self):
        revision = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
        bundle = self.root / "bundle"
        bundle.mkdir()
        for name in doctor["BUNDLE_FILES"]["claude"]:
            file = bundle / name
            file.write_bytes(subprocess.check_output(["git", "show", f"{revision}:control-plane/{name}"], cwd=ROOT))
            file.chmod((ROOT / "control-plane" / name).stat().st_mode & 0o777)
        alias = self.root / "alias"
        alias.symlink_to(bundle)
        self.assertEqual(doctor["verify_bundle"]("claude", revision, bundle)["state"], "verified")
        self.assertNotEqual(doctor["verify_bundle"]("claude", revision, alias)["state"], "verified")

    def test_linked_session_is_unavailable(self):
        path = self.root / "session"
        path.write_bytes(b"{}\n")
        path.chmod(0o600)
        os.link(path, self.root / "copy")
        self.assertEqual(doctor["inspect_codex_session"](path)["state"], "unavailable")

    def test_prompt_workspace_ignores_foreign_git_state(self):
        script = self.root / "codex"
        script.write_text('#!/bin/sh\n[ -d .git ] && [ -z "$GIT_DIR" ] && printf \'["EMDASH_RTK_DOCTOR_PROMPT"]\\n\'\n')
        script.chmod(0o700)
        foreign = self.root / "foreign"
        with patch.dict(os.environ, {"GIT_DIR": str(foreign)}):
            report = doctor["inspect_codex_prompt"](str(script))
        self.assertFalse(foreign.exists())
        self.assertEqual(report["state"], "rendered")

    def test_background_hook_cannot_prove_inline_output_replacement(self):
        script = self.root / ".local/share/emdash-rtk-claude-profile" / ("a" * 40) / "rtk-claude.py"
        script.parent.mkdir(parents=True)
        script.touch()
        binary = str(Path(sys.executable).resolve())
        command = shlex.join([binary, str(script), "--rtk", binary, "--store-root", str(self.root)])
        settings = self.root / "settings.json"
        for flags, state in [({}, "configured"), ({"async": True}, "degraded"), ({"asyncRewake": True}, "degraded")]:
            hook = {"type": "command", "command": command, **flags}
            settings.write_text(json.dumps({"hooks": {"PostToolUse": [{"matcher": "Bash", "hooks": [hook]}]}}))
            self.assertEqual(doctor["inspect_claude"](settings, binary)["state"], state)

    def test_existing_file_cannot_be_a_filter_project(self):
        path = self.root / "file"
        path.touch()
        self.assertEqual(doctor["inspect_filter_trust"](path, "rtk")["state"], "degraded")

    def test_missing_historical_manifest_requires_successful_empty_tree(self):
        reader = doctor["context_bundle_files"]
        for tree, expected in [(b"", True), (b"100644 blob object\tconfig/context-graph-runtime.json\0", False)]:
            results = [subprocess.CompletedProcess([], 1, b""), subprocess.CompletedProcess([], 0, tree)]
            with patch("subprocess.run", side_effect=results):
                if expected:
                    self.assertEqual(reader("a" * 40), [])
                else:
                    with self.assertRaises(ValueError):
                        reader("a" * 40)


if __name__ == "__main__":
    unittest.main()
