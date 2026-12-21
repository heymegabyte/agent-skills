import importlib.util
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location(
    "fleet_checkout_switch", Path(__file__).resolve().parents[1] / "bin/fleet-checkout-switch.py"
)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def git(checkout, *args):
    return subprocess.check_output(["git", "-C", checkout, *args], text=True).strip()


def fixture(checkout, content):
    checkout.mkdir()
    git(checkout, "init", "-q")
    (checkout / "sample").write_text(content)
    git(checkout, "add", "sample")
    git(checkout, "-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "fixture")
    return git(checkout, "rev-parse", "HEAD")


class FleetCheckoutSwitch(unittest.TestCase):
    def test_dirty_checkout_is_rejected_without_removing_local_work(self):
        with tempfile.TemporaryDirectory() as directory:
            checkout = Path(directory) / "repo"
            revision = fixture(checkout, "original")
            MODULE.git_checkout(checkout, revision)
            local = checkout / "unpublished"
            local.write_text("preserve")
            with self.assertRaisesRegex(ValueError, "contains local work"):
                MODULE.git_checkout(checkout, revision)
            self.assertEqual(local.read_text(), "preserve")

    def test_unsupported_host_refuses_before_creating_directories(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            with patch.object(MODULE.sys, "platform", "darwin"):
                with self.assertRaisesRegex(ValueError, "requires Linux"):
                    MODULE.switch(home, "a" * 40, "b" * 40)
            self.assertEqual(list(home.iterdir()), [])

    @unittest.skipUnless(sys.platform == "linux", "atomic checkout exchange requires Linux renameat2")
    def test_atomic_activation_rollback_and_dirty_refusal(self):
        with tempfile.TemporaryDirectory() as directory:
            home = Path(directory)
            repos = home / "ai/repos"
            revisions = repos / ".agent-skills-revisions"
            revisions.mkdir(parents=True, mode=0o700)
            old = repos / "agent-skills"
            previous = fixture(old, "old")
            candidate = revisions / "candidate"
            revision = fixture(candidate, "new")
            candidate = candidate.rename(revisions / revision)
            installed = home / ".agentskills"
            installed.symlink_to(old)
            inode = old.stat().st_ino
            dirty = old / "unpublished"
            dirty.write_text("preserve")
            with self.assertRaisesRegex(ValueError, "contains local work"):
                MODULE.switch(home, revision, previous)
            self.assertEqual(dirty.read_text(), "preserve")
            dirty.unlink()
            check = MODULE.git_checkout

            def fail_once_after_exchange(path, expected, *, clean=True):
                if path == old and expected == revision and not clean:
                    raise ValueError("injected post-exchange validation failure")
                return check(path, expected, clean=clean)

            with patch.object(MODULE, "git_checkout", side_effect=fail_once_after_exchange):
                with self.assertRaisesRegex(ValueError, "injected post-exchange"):
                    MODULE.switch(home, revision, previous)
            self.assertEqual(old.stat().st_ino, inode)
            self.assertEqual((old / "sample").read_text(), "old")
            self.assertEqual(installed.readlink(), old)
            receipt = MODULE.switch(home, revision, previous)
            self.assertEqual(receipt["state"], "activated")
            self.assertEqual(installed.readlink(), old)
            self.assertEqual((old / "sample").read_text(), "new")
            slot = repos / ".agent-skills-rollbacks" / receipt["slot"] / "checkout"
            self.assertEqual(slot.stat().st_ino, inode)
            self.assertEqual((slot / "sample").read_text(), "old")
            self.assertEqual(MODULE.switch(home, previous, revision, receipt["slot"])["state"], "rolled-back")
            self.assertEqual((old / "sample").read_text(), "old")
            self.assertEqual(old.stat().st_ino, inode)
            self.assertEqual((candidate / "sample").read_text(), "new")
            self.assertEqual(installed.readlink(), old)


if __name__ == "__main__":
    unittest.main()
