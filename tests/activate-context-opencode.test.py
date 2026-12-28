"""Check managed declarations in a private disposable OpenCode profile."""

import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "bootstrap/activate-context-opencode.py"


class Activation(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(prefix="PRIVATE_FIXTURE ")
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.profile = self.root / "profile"
        self.plugins = self.profile / "plugins"
        self.plugins.mkdir(parents=True)
        self.other = self.plugins / "other.js"
        self.other.write_bytes(b"unrelated")
        self.prefix = self.root / "tools"
        self.prefix.mkdir()
        self.plugin = self.prefix / "plugin.js"
        self.plugin.write_bytes(b"export function server() {}")
        self.target = self.plugins / "emdash-context-evidence.js"

    def invoke(self, action="activate", *extra, profile_flag="--profile"):
        result = subprocess.run(
            [
                sys.executable,
                "-B",
                SCRIPT,
                action,
                profile_flag,
                self.profile,
                "--prefix",
                self.prefix,
                "--plugin",
                self.plugin,
                *extra,
            ],
            capture_output=True,
            timeout=5,
            cwd=self.root,
        )
        self.assertEqual(self.other.read_bytes(), b"unrelated")
        self.assertNotIn(b"PRIVATE_FIXTURE", result.stderr)
        self.assertNotIn(b"Traceback", result.stderr)
        return result.returncode

    def test_conflicting_profile_does_not_create_unused_bundle(self):
        self.target.write_bytes(b"existing declaration")
        self.assertEqual(self.invoke(), 1)
        self.assertEqual(self.target.read_bytes(), b"existing declaration")
        self.assertEqual(list(self.prefix.iterdir()), [self.plugin])

    def test_nested_plugin_requires_controlled_parents(self):
        folder = self.prefix / "staging"
        folder.mkdir()
        self.plugin = self.plugin.rename(folder / self.plugin.name)
        folder.chmod(0o777)
        self.assertEqual(self.invoke(), 1)
        self.assertFalse(self.target.exists())

    def test_invalid_selectors_never_stage(self):
        for option, value in [
            ("--profile", self.profile),
            ("--prefix", self.prefix),
            ("--plugin", self.plugin),
            ("--PRIVATE_FIXTURE", "bad"),
        ]:
            with self.subTest(option=option):
                self.assertEqual(self.invoke("activate", option, value), 2)
        self.assertEqual(self.invoke(profile_flag="--prof"), 2)
        self.assertFalse(self.target.exists())
        self.assertEqual(list(self.prefix.iterdir()), [self.plugin])

    def test_unsafe_files_and_directories_cannot_be_activated(self):
        for entry in (self.plugin, self.profile, self.plugins, self.prefix):
            with self.subTest(entry=entry.name):
                mode = entry.stat().st_mode
                entry.chmod(mode | 0o022)
                try:
                    self.assertEqual(self.invoke(), 1)
                    self.assertFalse(self.target.exists())
                finally:
                    entry.chmod(mode)

    def test_idempotent_activation_and_rollback_after_removing_plugin(self):
        self.assertEqual(self.invoke(), 0)
        initial = self.target.read_bytes()
        self.assertEqual(self.invoke(), 0)
        self.assertEqual(self.target.read_bytes(), initial)
        self.plugin.unlink()
        self.assertEqual(self.invoke("rollback"), 0)
        self.assertFalse(self.target.exists())
        self.assertEqual(self.invoke("rollback"), 0)

    def test_rollback_preserves_conflicts_and_ambiguous_targets(self):
        self.assertEqual(self.invoke(), 0)
        self.assertEqual(self.invoke("rollback", "--profile", self.profile), 2)
        original = self.target.read_bytes()
        self.target.write_bytes(b"foreign")
        for action in ("activate", "rollback"):
            self.assertEqual(self.invoke(action), 1)
            self.assertEqual(self.target.read_bytes(), b"foreign")
        self.target.unlink()
        self.other_target = self.root / "outside"
        self.other_target.write_bytes(original)
        self.target.symlink_to(self.other_target)
        for action in ("activate", "rollback"):
            self.assertEqual(self.invoke(action), 1)
            self.assertTrue(self.target.is_symlink())


if __name__ == "__main__":
    unittest.main()
