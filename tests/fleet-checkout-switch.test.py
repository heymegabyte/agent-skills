import importlib.util
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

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

    def test_missing_wrapper_uses_only_known_linux_abis(self):
        for machine, number in (("aarch64", 276), ("x86_64", 316)):
            libc = Mock(spec=["syscall"])
            libc.syscall.return_value = 0
            with (
                patch.object(MODULE.ctypes, "CDLL", return_value=libc),
                patch.object(MODULE.os, "uname", return_value=Mock(machine=machine)),
                patch.object(MODULE.sys, "platform", "linux"),
            ):
                MODULE.exchange(Path("left"), Path("right"))
                libc.syscall.assert_called_once_with(number, -100, b"left", -100, b"right", 2)

    def test_missing_wrapper_unknown_abi_stops(self):
        libc = Mock(spec=["syscall"])
        with (
            patch.object(MODULE.ctypes, "CDLL", return_value=libc),
            patch.object(MODULE.os, "uname", return_value=Mock(machine="unknown")),
            patch.object(MODULE.sys, "platform", "linux"),
            self.assertRaisesRegex(ValueError, "unavailable"),
        ):
            MODULE.exchange(Path("left"), Path("right"))
        libc.syscall.assert_not_called()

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
            self.assertEqual(list((repos / ".agent-skills-rollbacks").glob("switch-*")), [])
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


class WorktreeCustody(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name).resolve()
        repos = self.home / "ai/repos"
        revisions = repos / ".agent-skills-revisions"
        revisions.mkdir(parents=True, mode=0o700)
        self.active = repos / "agent-skills"
        self.previous = fixture(self.active, "old")
        candidate = revisions / "candidate"
        self.revision = fixture(candidate, "new")
        self.candidate = candidate.rename(revisions / self.revision)
        self.installed = self.home / ".agentskills"
        self.installed.symlink_to(self.active)
        self.slot = repos / ".agent-skills-rollbacks/switch-12345678/checkout"

    def rollback_layout(self):
        self.slot.parent.mkdir(parents=True, mode=0o700)
        self.slot.parent.parent.chmod(0o700)
        self.active.rename(self.slot)
        self.active.symlink_to(self.candidate)

    def switch(self, rollback):
        if rollback:
            return MODULE.switch(self.home, self.previous, self.revision, self.slot.parent.name)
        return MODULE.switch(self.home, self.revision, self.previous)

    def refuse(self, rollback, reason="linked worktrees"):
        before = self.installed.stat().st_ino
        with patch.object(MODULE.sys, "platform", "linux"), patch.object(MODULE, "exchange") as exchange:
            exchange.side_effect = AssertionError("unsafe exchange attempted")
            with self.assertRaisesRegex(ValueError, reason):
                self.switch(rollback)
            exchange.assert_not_called()
        self.assertEqual(self.installed.readlink(), self.active)
        self.assertEqual(self.installed.stat().st_ino, before)
        self.assertEqual((self.installed / "sample").read_text(), "new" if rollback else "old")

    def linked(self, source):
        child = self.home / "linked with spaces"
        git(source, "worktree", "add", "-q", "--detach", str(child), "HEAD")
        self.assertEqual(git(child, "branch", "--show-current"), "")
        return child

    def test_failed_exchange_removes_only_its_unused_slot(self):
        self.slot.parent.mkdir(mode=0o700, parents=True)
        self.slot.parent.parent.chmod(0o700)
        self.slot.write_text("prior")
        with (
            patch.object(MODULE.sys, "platform", "linux"),
            patch.object(MODULE, "exchange", side_effect=OSError("exchange refused")),
            self.assertRaisesRegex(OSError, "exchange refused"),
        ):
            self.switch(False)
        self.assertEqual(self.slot.read_text(), "prior")
        self.assertEqual(list(self.slot.parent.parent.glob("switch-*")), [self.slot.parent])
        self.assertEqual(git(self.installed, "rev-parse", "HEAD"), self.previous)

    def test_active_alias_must_select_the_managed_revision(self):
        moved = self.active.rename(self.home / "elsewhere")
        self.active.symlink_to(moved)
        self.refuse(False, "unmanaged")

    def test_rollback_alias_must_select_the_managed_revision(self):
        self.rollback_layout()
        moved = self.slot.rename(self.home / "elsewhere")
        self.slot.symlink_to(moved)
        self.refuse(True, "unmanaged")

    def test_rollback_directory_must_be_private(self):
        self.rollback_layout()
        self.slot.parent.chmod(0o755)
        self.refuse(True, "rollback directory")

    def test_installed_link_is_checked_after_candidate_validation(self):
        check = MODULE.git_checkout

        def redirect(path, expected, *, clean=True):
            check(path, expected, clean=clean)
            if path == self.candidate:
                self.installed.unlink()
                self.installed.symlink_to(self.candidate)

        with (
            patch.object(MODULE.sys, "platform", "linux"),
            patch.object(MODULE, "git_checkout", side_effect=redirect),
            patch.object(MODULE, "exchange") as exchange,
        ):
            with self.assertRaisesRegex(ValueError, "installed link"):
                self.switch(False)
            exchange.assert_not_called()

    def test_detached_worktree_remains_usable(self):
        child = self.linked(self.active)
        (child / "sample").write_text("pending")
        self.assertEqual(git(self.active, "status", "--porcelain"), "")
        self.refuse(False)
        self.assertFalse(self.slot.parent.parent.exists())
        self.assertEqual(git(child, "rev-parse", "HEAD"), self.previous)
        self.assertEqual((child / "sample").read_text(), "pending")

    def test_missing_retained_worktree_is_not_pruned(self):
        child = self.linked(self.candidate)
        child.rename(self.home / "offline")
        records = git(self.candidate, "worktree", "list", "--porcelain")
        self.assertIn(str(child), records)
        self.refuse(False)
        self.assertEqual(git(self.candidate, "worktree", "list", "--porcelain"), records)

    def test_rollback_refuses_active_links(self):
        self.rollback_layout()
        child = self.linked(self.active)
        self.refuse(True)
        self.assertEqual(git(child, "rev-parse", "HEAD"), self.revision)

    def test_rollback_refuses_missing_slot_links_even_without_clean_check(self):
        self.rollback_layout()
        self.linked(self.slot).rename(self.home / "offline")
        self.refuse(True)
        self.assertEqual((self.slot / "sample").read_text(), "old")

    def test_linked_checkout_git_file_is_not_a_primary(self):
        child = self.linked(self.active)
        self.assertTrue((child / ".git").is_file())
        with self.assertRaisesRegex(ValueError, "self-contained"):
            MODULE.git_checkout(child, self.previous, clean=False)

    def test_registration_directory_cannot_be_redirected(self):
        elsewhere = self.home / "elsewhere"
        elsewhere.mkdir()
        (self.active / ".git/worktrees").symlink_to(elsewhere)
        self.refuse(False)

    def test_partial_registration_refuses_even_if_git_omits_it(self):
        (self.active / ".git/worktrees/incomplete").mkdir(parents=True)
        self.refuse(False)
        self.assertFalse(self.slot.parent.parent.exists())

    def test_external_common_directory_refuses(self):
        with patch.dict(MODULE.os.environ, {"GIT_COMMON_DIR": str(self.candidate / ".git")}):
            with self.assertRaisesRegex(ValueError, "self-contained"):
                MODULE.git_checkout(self.active, self.previous, clean=False)

    def test_link_created_during_candidate_validation_is_rechecked(self):
        check = MODULE.git_checkout

        def check_then_link(path, expected, *, clean=True):
            check(path, expected, clean=clean)
            if path == self.candidate:
                self.linked(self.active)

        with patch.object(MODULE, "git_checkout", side_effect=check_then_link):
            self.refuse(False)
        self.assertEqual(list(self.slot.parent.parent.glob("switch-*")), [])

    def test_registration_created_in_rollback_slot_before_exchange(self):
        self.rollback_layout()
        check = MODULE.git_checkout

        def check_then_link(path, expected, *, clean=True):
            check(path, expected, clean=clean)
            if path == self.slot:
                self.linked(self.slot)

        with patch.object(MODULE, "git_checkout", side_effect=check_then_link):
            self.refuse(True)

    def test_clean_forward_and_rollback_with_simulated_exchange(self):
        # Exercise the guard on non-Linux hosts. Only the Linux test proves atomicity.
        def simulate_exchange(left, right):
            saved = self.home / "saved"
            left.rename(saved)
            right.rename(left)
            saved.rename(right)

        inode = self.active.stat().st_ino
        with patch.object(MODULE.sys, "platform", "linux"), patch.object(MODULE, "exchange", simulate_exchange):
            receipt = self.switch(False)
            self.assertEqual(receipt["state"], "activated")
            self.assertEqual(git(self.installed, "rev-parse", "HEAD"), self.revision)
            restored = MODULE.switch(self.home, self.previous, self.revision, receipt["slot"])
            self.assertEqual(restored["state"], "rolled-back")
            self.assertEqual(git(self.installed, "rev-parse", "HEAD"), self.previous)
            self.assertEqual(self.installed.stat().st_ino, inode)

    def test_independent_checkout_with_empty_registration_directory(self):
        (self.active / ".git/worktrees").mkdir()
        MODULE.git_checkout(self.active, self.previous)
        MODULE.git_checkout(self.candidate, self.revision, clean=False)


if __name__ == "__main__":
    unittest.main()
