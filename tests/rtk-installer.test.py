"""Check setup and inspection with local archives and disposable prefixes."""

import fcntl
import hashlib
import io
import os
import platform
import runpy
import subprocess
import sys
import tarfile
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "control-plane"))
installer = runpy.run_path(str(ROOT / "bootstrap/install-rtk.py"))
doctor = runpy.run_path(str(ROOT / "control-plane/rtk-doctor.py"))
PAYLOAD = b"#!/bin/sh\nprintf 'rtk 1.0.0\\n'\n"


def release(path, entries):
    with tarfile.open(path, "w:gz") as bundle:
        for name, data in entries:
            member = tarfile.TarInfo(name)
            member.size = len(data)
            member.mode = 0o755
            bundle.addfile(member, io.BytesIO(data))
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    return ("1.0.0", "0" * 40, {(platform.system(), platform.machine()): ("fixture", digest)})


class Installer(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory())).resolve()
        self.enterContext(redirect_stdout(io.StringIO()))
        self.prefix = self.root / "local"
        self.archive = self.root / "rtk-oss-fixture.tar.gz"
        self.pin = release(self.archive, [("rtk", PAYLOAD)])
        self.digest = next(iter(self.pin[2].values()))[1]
        self.binary = self.prefix / "share" / "emdash-rtk" / ("1.0.0-" + self.digest) / "rtk"
        self.active = self.prefix / "bin/rtk"

    def install(self, **kwargs):
        installer["install"](self.prefix, self.root, True, release=self.pin, **kwargs)

    def test_path_change_after_cache_lookup_does_not_install_substitute(self):
        namespace = installer["install"].__globals__
        lookup = namespace["archive_for"]

        def replace(*args, **kwargs):
            path = lookup(*args, **kwargs)
            release(path, [("rtk", PAYLOAD + b"# substitute\n")])
            return path

        with patch.dict(namespace, {"archive_for": replace}), self.assertRaises(ValueError):
            self.install()
        self.assertFalse(self.active.exists())

    def test_duplicate_executable_is_rejected_before_probe(self):
        self.pin = release(self.archive, [("rtk", PAYLOAD), ("rtk", PAYLOAD)])
        with patch("subprocess.check_output", return_value="rtk 1.0.0") as probe, self.assertRaises(ValueError):
            self.install()
        probe.assert_not_called()

    def test_doctor_rejects_duplicate_executable(self):
        pin = release(self.archive, [("rtk", PAYLOAD), ("rtk", PAYLOAD)])
        binary = self.root / "rtk"
        binary.write_bytes(PAYLOAD)
        binary.chmod(0o755)
        self.assertEqual(doctor["inspect_binary"](str(binary), self.archive, pin)["state"], "degraded")

    def test_stage_preserves_indirect_active_target(self):
        self.binary.parent.mkdir(parents=True)
        self.binary.write_bytes(b"existing")
        self.active.parent.mkdir(parents=True)
        alias = self.root / "alias"
        alias.symlink_to(self.binary)
        self.active.symlink_to(alias)
        with self.assertRaises(ValueError):
            self.install(stage_only=True)
        self.assertEqual(self.active.read_bytes(), b"existing")

    def test_redirected_version_directory_is_rejected(self):
        self.binary.parent.parent.mkdir(parents=True)
        elsewhere = self.root / "outside"
        elsewhere.mkdir()
        self.binary.parent.symlink_to(elsewhere)
        with self.assertRaises(ValueError):
            self.install()
        self.assertEqual(list(elsewhere.iterdir()), [])

    def test_busy_activation_returns_before_release_and_allows_retry(self):
        artifact = installer["ARTIFACTS"].get((platform.system(), platform.machine()))
        if artifact is None:
            self.skipTest("No default pin for this host")
        target = self.binary.parent.parent / (installer["VERSION"] + "-" + artifact[1]) / "rtk"
        target.parent.mkdir(parents=True)
        target.write_bytes(PAYLOAD)
        self.active.parent.mkdir(parents=True)
        link = os.path.relpath(target, self.active.parent)
        self.active.symlink_to(link)
        command = [sys.executable, "-B", ROOT / "bootstrap/install-rtk.py", "--prefix", self.prefix, "--remove"]
        lock = self.active.parent / ".emdash-rtk.lock"
        lock.touch(mode=0o600)
        with lock.open("r+b") as holder:
            fcntl.flock(holder, fcntl.LOCK_EX)
            result = subprocess.run(command, capture_output=True, timeout=5)
            self.assertEqual(result.returncode, 1)
            self.assertIn(b"activation lock is busy", result.stderr)
            self.assertTrue(os.path.samestat(os.fstat(holder.fileno()), lock.stat()))
            self.assertEqual(os.readlink(self.active), link)
        subprocess.run(command, capture_output=True, timeout=5, check=True)
        self.assertFalse(os.path.lexists(self.active))
        self.assertEqual(target.read_bytes(), PAYLOAD)

    def test_linked_lock_cannot_serialize_publication(self):
        self.active.parent.mkdir(parents=True)
        owner = self.root / "owner"
        owner.write_bytes(b"mine")
        os.link(owner, self.active.parent / ".emdash-rtk.lock")
        with self.assertRaises(ValueError):
            self.install()
        self.assertFalse(self.binary.exists())

    def test_oversized_transfer_stops_before_publication(self):
        fetch = installer["archive_for"]
        payload = b"x" * 200
        with (
            patch.dict(fetch.__globals__, {"MAX_ARCHIVE": 100}),
            patch("urllib.request.urlopen", return_value=io.BytesIO(payload)),
            self.assertRaises(ValueError),
        ):
            fetch(self.root, "large", hashlib.sha256(payload).hexdigest(), False)
        self.assertFalse((self.root / "large").exists())

    def test_cache_arriving_during_download_is_preserved(self):
        fetch = installer["archive_for"]
        path = self.root / "late"

        def receive(*args, **kwargs):
            path.write_bytes(b"owner")
            return io.BytesIO(b"expected")

        with patch("urllib.request.urlopen", side_effect=receive), self.assertRaises(ValueError):
            fetch(self.root, path.name, hashlib.sha256(b"expected").hexdigest(), False)
        self.assertEqual(path.read_bytes(), b"owner")

    def test_interrupted_download_leaves_no_partial_archive(self):
        fetch = installer["archive_for"]
        response = io.BytesIO(b"prefix")
        with (
            patch("urllib.request.urlopen", return_value=response),
            patch.object(response, "read", side_effect=[b"prefix", OSError("interrupted")]),
            self.assertRaises(OSError),
        ):
            fetch(self.root, "partial", self.digest, False)
        self.assertEqual(list(self.root.iterdir()), [self.archive])

    def test_expansion_and_binary_limits_preserve_active_link(self):
        self.install()
        initial = os.readlink(self.active)
        for key in ("MAX_EXPANDED", "MAX_BINARY"):
            with patch.dict(installer["install"].__globals__, {key: 8}), self.assertRaises(ValueError):
                self.install()
            self.assertEqual(os.readlink(self.active), initial)

    def test_changed_candidate_after_version_probe_is_not_published(self):
        def probe(args, **kwargs):
            Path(args[0]).write_bytes(b"different")
            return "rtk 1.0.0"

        with patch("subprocess.check_output", side_effect=probe), self.assertRaises(ValueError):
            self.install()
        self.assertFalse(self.active.exists())

    def test_doctor_rejects_replaced_executable_after_version_probe(self):
        self.install()

        def probe(args, **kwargs):
            self.binary.write_bytes(b"modified")
            return type("Result", (), {"returncode": 0, "stdout": b"rtk 1.0.0"})()

        with patch("subprocess.run", side_effect=probe):
            receipt = doctor["inspect_binary"](str(self.active), self.archive, self.pin)
        self.assertEqual(receipt["state"], "degraded")


if __name__ == "__main__":
    unittest.main()
