"""No host hooks, live accounts or configuration are touched."""

import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

BIN = Path(__file__).resolve().parents[1] / "bin"


class MaintenanceTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
        self.env.update(
            HOME=str(self.root),
            GIT_CONFIG_NOSYSTEM="1",
            GIT_CONFIG_GLOBAL=os.devnull,
            PATH=str(self.root) + os.pathsep + os.environ["PATH"],
        )

    def call(self, name, *args):
        return subprocess.run(
            [BIN / name, *args], cwd=self.root, env=self.env, capture_output=True, text=True, timeout=10
        )

    def test_read_only_version(self):
        fake = self.root / "claude"
        fake.write_text('#!/bin/sh\nprintf "%s\\n" "$*" >> seen\nexit 3\n')
        fake.chmod(0o700)
        result = self.call("check-version.sh")
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual((self.root / "seen").read_text(), "--version\n")

    def test_successful_version_check_does_not_inherit_billing(self):
        fake = self.root / "claude"
        fake.write_text(
            '#!/bin/sh\n[ "$*" = "--version" ] && [ -z "$ANTHROPIC_API_KEY" ] || exit 7\nprintf "local-version"\n'
        )
        fake.chmod(0o700)
        self.env["ANTHROPIC_API_KEY"] = "test-override"
        result = self.call("check-version.sh")
        self.assertEqual(result.returncode, 0, result)
        self.assertIn("local-version", result.stdout)
        self.assertNotIn("up to date", result.stdout.lower())

    def test_rotation(self):
        log = self.root / ".claude/hooks/.hook-execution.log"
        log.parent.mkdir(parents=True)
        backup = log.with_suffix(".log.1")
        log.write_bytes(b"x" * 1048576)
        self.assertEqual(self.call("rotate-hook-log.sh").returncode, 0)
        self.assertFalse(backup.exists())
        with log.open("ab") as stream:
            stream.write(b"y")
        self.assertEqual(self.call("rotate-hook-log.sh").returncode, 0)
        self.assertEqual(backup.stat().st_size, 1048577)
        self.assertEqual(log.stat().st_size, 0)
        self.assertEqual(log.stat().st_mode & 0o777, 0o600)
        log.unlink()
        log.symlink_to(backup)
        self.assertNotEqual(self.call("rotate-hook-log.sh").returncode, 0)
        self.assertEqual(backup.stat().st_size, 1048577)

    def test_linked_backup_is_refused_without_truncation(self):
        log = self.root / ".claude/hooks/.hook-execution.log"
        log.parent.mkdir(parents=True)
        log.write_bytes(b"x" * 1048577)
        backup = log.with_suffix(".log.1")
        backup.symlink_to(self.root / "other")
        self.assertNotEqual(self.call("rotate-hook-log.sh").returncode, 0)
        self.assertEqual(log.stat().st_size, 1048577)
        self.assertTrue(backup.is_symlink())

    def test_binding_report(self):
        cfg = self.root / "wrangler.toml"
        cfg.write_text(
            '[[d1_databases]]\nbinding="hidden_name"\ndatabase_id="internal"\n'
            '[[env.prod.kv_namespaces]]\nbinding="hidden_name"\n'
        )
        result = self.call("emdash-cost-check")
        self.assertEqual(result.returncode, 0, result)
        self.assertNotIn("hidden_name", result.stdout)
        self.assertNotIn("internal", result.stdout)
        self.assertIn("D1: 1", result.stdout)
        self.assertIn("KV: 1", result.stdout)
        cfg.write_text("private invalid content")
        result = self.call("emdash-cost-check")
        self.assertNotEqual(result.returncode, 0)
        self.assertNotIn("private invalid", result.stderr)

    def test_prepare_preserves_owned_hooks(self):
        repo = self.root / "source checkout"
        (repo / "bin/lib").mkdir(parents=True)
        for name in ["install-hooks.sh", "lib/local_maintenance.py"]:
            if (BIN / name).exists():
                shutil.copy2(BIN / name, repo / "bin" / name)

        def prepare():
            return self.call(repo / "bin/install-hooks.sh")

        self.assertEqual(prepare().returncode, 0)
        subprocess.run(["git", "init", "-q", str(repo)], env=self.env, check=True)
        hook = repo / ".git/hooks/pre-commit"
        hook.write_text("independent")
        self.assertEqual(prepare().returncode, 0)
        self.assertEqual(hook.read_text(), "independent")
        hook.unlink()
        target = self.root / "private"
        target.write_text("independent")
        hook.symlink_to(target)
        prepare()
        self.assertEqual(target.read_text(), "independent")
        hook.unlink()
        self.assertEqual(prepare().returncode, 0)
        self.assertTrue(os.access(hook, os.X_OK))
        first = hook.stat().st_ino
        self.assertEqual(prepare().returncode, 0)
        self.assertEqual(hook.stat().st_ino, first)
        hook.unlink()
        subprocess.run(["git", "-C", str(repo), "config", "core.hooksPath", ".hooks"], env=self.env, check=True)
        self.assertEqual(prepare().returncode, 0)
        self.assertFalse(hook.exists())


if __name__ == "__main__":
    unittest.main()
