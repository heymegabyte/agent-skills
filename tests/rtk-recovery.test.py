"""Exercise the recovery boundary with disposable local files and synthetic events."""

import fcntl
import importlib
import os
import runpy
import subprocess
import sys
import time
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

CONTROL = Path(__file__).resolve().parents[1] / "control-plane"
sys.path.insert(0, str(CONTROL))
stores = importlib.import_module("rtk_artifacts")
output = importlib.import_module("rtk_output")

HOOK = CONTROL / "rtk-claude.py"
RECOVER = CONTROL / "rtk-recover.py"
claude = runpy.run_path(str(HOOK))


class Recovery(unittest.TestCase):
    def setUp(self):
        temporary = TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name).resolve()
        self.store = stores.Artifacts(self.root / "private")
        self.folder = self.store.directory

    def test_linked_files_are_not_artifacts_or_writable_journals(self):
        ref = self.store.retain(b"original")
        os.link(self.folder / ref, self.root / "alias")
        with self.assertRaises(OSError):
            self.store.recover(ref)
        for journal in (stores.RECOVERY_JOURNAL, "observations.jsonl"):
            path = self.folder / journal
            path.touch(mode=0o600)
            os.link(path, self.root / journal)
            if journal == stores.RECOVERY_JOURNAL:
                self.store.record_recovery(5)
            else:
                claude["append_observation"](self.folder, {"event": "native_bash_failure"})
            self.assertEqual(path.read_bytes(), b"")
        with self.assertRaises(OSError):
            self.store.recovery_stats()

    def test_store_swap_cannot_redirect_reads_or_writes(self):
        ref = self.store.retain(b"original")
        self.folder.rename(self.root / "saved")
        other = stores.Artifacts(self.root / "other")
        (other.directory / ref).write_bytes(b"wrong")
        (other.directory / ref).chmod(0o600)
        self.folder.symlink_to(other.directory, target_is_directory=True)
        with self.assertRaises(OSError):
            self.store.recover(ref)
        with self.assertRaises(OSError):
            self.store.retain(b"unexpected")
        self.store.record_recovery(8)
        self.assertEqual(list(other.directory.iterdir()), [other.directory / ref])

    def test_replaced_directory_is_rejected(self):
        self.folder.rename(self.root / "saved")
        self.folder.mkdir(mode=0o700)
        with self.assertRaises(OSError):
            self.store.retain(b"wrong")
        self.assertEqual(list(self.folder.iterdir()), [])

    def test_changed_file_is_rejected(self):
        ref = self.store.retain(b"initial")
        path = self.folder / ref
        inode = path.stat().st_ino
        original = os.fstat

        def changed(fd):
            info = original(fd)
            if info.st_ino == inode and info.st_size == 7:
                path.write_bytes(b"modified")
            return info

        with patch.object(stores.os, "fstat", side_effect=changed):
            with self.assertRaises(OSError):
                self.store.recover(ref)

    def test_full_journals_and_invalid_sizes_are_ignored(self):
        journal = self.folder / "observations.jsonl"
        journal.write_bytes(b"{}\n" * 21845)
        journal.chmod(0o600)
        claude["append_observation"](self.folder, {"event": "native_bash_failure"})
        self.assertEqual(journal.stat().st_size, 65535)
        for size in (-1, True, stores.MAX_TOTAL_BYTES + 1):
            self.store.record_recovery(size)
        self.assertIsNone(self.store.recovery_stats())
        self.store.record_recovery(0)
        self.assertEqual(self.store.recovery_stats(), {"observed_retrievals": 1, "observed_returned_bytes": 0})

    def test_busy_and_malformed_expired_stores_are_preserved(self):
        with subprocess.Popen([sys.executable, "-c", "pass"]) as child:
            child.wait(timeout=5)
        old = time.time() - stores.LIFETIME_SECONDS - 100
        for malformed in (False, True):
            run = stores.create_run(self.folder, child.pid)
            stores.Artifacts(run).retain(b"raw")
            if malformed:
                (run / ".owner-pid").write_bytes(str(child.pid).encode().ljust(32, b" ") + b"bad")
            for path in [*run.iterdir(), run]:
                os.utime(path, (old, old))
            with (run / ".lock").open("rb") as lock:
                fcntl.flock(lock, fcntl.LOCK_EX)
                self.assertEqual(stores.prune_runs(self.folder), 0)
                self.assertTrue(run.is_dir())
            self.assertEqual(stores.prune_runs(self.folder), 0 if malformed else 1)

    def test_hook_ignores_malformed_or_duplicate_input(self):
        env = {"HOME": str(self.root), "EMDASH_RTK_CLAUDE_RECEIPTS": "1"}
        failure = '{"tool_name":"other","tool_name":"Bash","hook_event_name":"PostToolUseFailure","session_id":"00000000-0000-0000-0000-000000000000","tool_use_id":"x"}'
        for raw in [failure, "[" * 4000 + "]" * 4000]:
            run = subprocess.run(
                [sys.executable, HOOK, "--store-root", self.folder],
                text=True,
                input=raw,
                env=env,
                timeout=5,
                capture_output=True,
            )
            self.assertEqual((run.returncode, run.stdout, run.stderr[:60]), (0, "", ""))
        self.assertFalse((self.folder / "observations.jsonl").exists())

    def test_binary_filter_output_never_replaces_original(self):
        raw = b"untracked\n" * 100
        with (
            patch.dict(os.environ, RTK_DISABLED="0"),
            patch.object(
                output.subprocess,
                "run",
                return_value=subprocess.CompletedProcess([], 0, b"bad\0text", b""),
            ),
        ):
            shown, status = output.present(
                "git status", raw, exit_code=0, truncated=False, binary="/fixture", retain=self.store.retain
            )
        self.assertEqual(status, "degraded")
        self.assertEqual(shown, raw)
        self.assertEqual(list(self.folder.iterdir()), [])

    def test_recovery_cli_rejects_empty_paths_and_cr_markers(self):
        ref = self.store.retain(b"match\r\n")
        for args in [
            ["--stats-store", ""],
            ["--prune-root", ""],
            ["--store", str(self.folder), "--contains", "\r", ref],
        ]:
            run = subprocess.run([sys.executable, RECOVER, *args], cwd=self.folder, capture_output=True, timeout=5)
            self.assertEqual(run.returncode, 2)
            self.assertNotIn(b"Traceback", run.stderr)

    def invoke(self, *args):
        return subprocess.run([sys.executable, "-B", RECOVER, *args], cwd=self.root, capture_output=True, timeout=5)

    def test_private_failures_and_repeated_arguments_have_no_observations(self):
        ref = self.store.retain(b"PRIVATE_FIXTURE\n")
        missing = self.root / "PRIVATE_FIXTURE"
        for args, status in [
            (["--store", missing, ref], 1),
            (["--stats-store", missing], 1),
            (["--stats-s", self.folder], 2),
            (["--stats-store", missing, "--stats-store", self.folder], 2),
            (["--store", missing, "--store", self.folder, ref], 2),
            (["--store", self.folder, "--contains", "x", "--contains", "PRIVATE_FIXTURE", ref], 2),
            (["--store", self.folder, "--PRIVATE_FIXTURE", ref], 2),
        ]:
            with self.subTest(args=args):
                result = self.invoke(*args)
                self.assertEqual(result.returncode, status)
                self.assertEqual(result.stdout, b"")
                self.assertTrue(result.stderr)
                self.assertNotIn(b"PRIVATE_FIXTURE", result.stderr)
                self.assertNotIn(b"Traceback", result.stderr)
        self.assertIsNone(self.store.recovery_stats())

    def test_duplicate_cleanup_never_removes_an_expired_run(self):
        with subprocess.Popen([sys.executable, "-c", "pass"]) as child:
            child.wait(timeout=5)
        run = stores.create_run(self.folder, child.pid)
        old = time.time() - stores.LIFETIME_SECONDS - 100
        for item in [*run.iterdir(), run]:
            os.utime(item, (old, old))
        for args in [["--prune-root", self.root, "--prune-root", self.folder], ["--prune", self.folder]]:
            self.assertEqual(self.invoke(*args).returncode, 2)
            self.assertTrue(run.is_dir())
        result = self.invoke("--prune-root", self.folder)
        self.assertEqual(result.returncode, 0)
        self.assertFalse(run.exists())

    def test_failed_output_never_counts_as_a_retrieval(self):
        ref = self.store.retain(b"private" * 20000)
        read_end, write_end = os.pipe()
        os.close(read_end)
        with os.fdopen(write_end, "wb") as sink:
            result = subprocess.run(
                [sys.executable, "-B", RECOVER, "--store", self.folder, ref],
                stdout=sink,
                stderr=subprocess.PIPE,
                timeout=5,
            )
        self.assertNotEqual(result.returncode, 0)
        self.assertNotIn(b"Traceback", result.stderr)
        self.assertIsNone(self.store.recovery_stats())


if __name__ == "__main__":
    unittest.main()
