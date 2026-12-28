"""Check local archive staging with disposable prefixes and synthetic release pins."""

import hashlib
import io
import os
import runpy
import tarfile
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import patch

SCRIPT = Path(__file__).resolve().parents[1] / "bootstrap/stage-context-tools.py"
module = runpy.run_path(str(SCRIPT))
stage = module["stage"]


def archive(path, entries):
    with tarfile.open(path, "w:gz") as bundle:
        for name, content in entries.items():
            member = tarfile.TarInfo(name)
            member.size = len(content)
            member.mode = 0o755 if name == "bin/tool" else 0o644
            bundle.addfile(member, io.BytesIO(content))
    return hashlib.sha256(path.read_bytes()).hexdigest()


class Staging(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.source = self.root / "context-mode.tar.gz"
        self.dest = self.root / "prefix" / "release"
        self.pin = archive(self.source, {"bin/tool": b"verified"})

    def install(self):
        stage(self.source, self.pin, self.dest)

    def test_verified_snapshot(self):
        other = self.root / "other"
        archive(other, {"bin/tool": b"replaced"})
        original = tarfile.open

        def change_input(*args, **kwargs):
            self.source.write_bytes(other.read_bytes())
            return original(*args, **kwargs)

        with patch.object(tarfile, "open", change_input):
            self.install()
        self.assertEqual((self.dest / "bin/tool").read_bytes(), b"verified")

    def test_repeat_permissions_and_links(self):
        self.install()
        tool = self.dest / "bin/tool"
        with patch.object(Path, "read_bytes", side_effect=AssertionError("whole-file read")):
            self.install()
        for path, mode in [(self.dest, 0o755), (tool.parent, 0o777), (tool, 0o4700)]:
            with self.subTest(path=path):
                path.chmod(mode)
                with self.assertRaises(ValueError):
                    self.install()
                path.chmod(0o700)
        tool.parent.chmod(0o755)
        self.install()
        os.link(tool, self.root / "other")
        with self.assertRaises(ValueError):
            self.install()

    def test_oversize_and_fifo_inputs(self):
        with self.source.open("r+b") as file:
            file.truncate(module["MAX_ARCHIVE"] + 1)
        with self.assertRaisesRegex(ValueError, "size limit"):
            self.install()
        self.source.unlink()
        os.mkfifo(self.source)
        with self.assertRaisesRegex(ValueError, "regular archive"):
            self.install()
        self.assertFalse(self.dest.exists())

    def test_linked_archive(self):
        link = self.root / "linked"
        link.symlink_to(self.source)
        with self.assertRaises((OSError, ValueError)):
            stage(link, self.pin, self.dest)
        self.assertFalse(self.dest.exists())

    def test_rtk_rejects_missing_or_invalid_manifest(self):
        for entries in [
            {"file": b"data"},
            {"hooks/claude-code.json": b"{}"},
            {"hooks/claude-code.json": b'{"hooks":{"PostToolUse":[{"matcher":"^(Bash|Bash)$"}]}}'},
        ]:
            pin = archive(self.source, entries)
            with self.assertRaises(ValueError):
                stage(self.source, pin, self.dest, rtk_owns_bash=True)
            self.assertFalse(self.dest.exists())

    def test_interrupted_extraction_and_bad_inputs_leave_no_stage(self):
        with patch("shutil.copyfileobj", side_effect=KeyboardInterrupt), self.assertRaises(KeyboardInterrupt):
            self.install()
        with self.assertRaisesRegex(ValueError, "Checksum mismatch"):
            stage(self.source, "0" * 64, self.dest)
        for name in ("../outside", "/absolute"):
            pin = archive(self.source, {name: b"data"})
            with self.assertRaisesRegex(ValueError, "Unsafe archive member"):
                stage(self.source, pin, self.dest)
        self.assertEqual(list(self.dest.parent.iterdir()), [])

    def test_drift_never_repairs_or_follows_existing_paths(self):
        self.install()
        tool = self.dest / "bin/tool"
        tool.write_bytes(b"modified")
        with self.assertRaisesRegex(ValueError, "Installed file drift"):
            self.install()
        self.assertEqual(tool.read_bytes(), b"modified")
        tool.unlink()
        tool.symlink_to(self.source)
        with self.assertRaisesRegex(ValueError, "Installed file drift"):
            self.install()
        tool.unlink()
        os.mkfifo(tool)
        with self.assertRaisesRegex(ValueError, "Installed file drift"):
            self.install()

    def test_late_failure_withholds_all_paths_and_keeps_valid_release(self):
        first = self.root / "codebase-memory-mcp-test.tar.gz"
        first_pin = archive(first, {"bin/tool": b"first"})
        pins = {("Test", "test"): ("test", first_pin)}
        args = ["stage", "--archives", str(self.root), "--prefix", str(self.dest.parent), "--claude-rtk-plugin"]
        out, err = io.StringIO(), io.StringIO()
        with (
            patch.dict(module["main"].__globals__, CBM_ARTIFACTS=pins, CONTEXT_SHA256=self.pin),
            patch("platform.system", return_value="Test"),
            patch("platform.machine", return_value="test"),
            patch("sys.argv", args),
            redirect_stdout(out),
            redirect_stderr(err),
            self.assertRaises(SystemExit) as failure,
        ):
            module["main"]()
        self.assertEqual(failure.exception.code, 1)
        self.assertEqual(out.getvalue(), "")
        self.assertIn("Missing Claude hook manifest", err.getvalue())
        self.assertEqual(len(list(self.dest.parent.iterdir())), 2)


if __name__ == "__main__":
    unittest.main()
