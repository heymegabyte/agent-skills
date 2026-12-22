"""Check native search recovery with disposable inputs and synthetic process results."""

import runpy
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

CONTROL = Path(__file__).resolve().parents[1]
with patch.object(sys, "path", [str(CONTROL), *sys.path]):
    probe = runpy.run_path(str(CONTROL / "rtk-contract.py"))["probe_ripgrep"]


class SearchRecovery(unittest.TestCase):
    def test_ripgrep_requires_replay_content_even_on_success(self):
        def present(command, raw, *, retain, exit_code, **kwargs):
            if exit_code:
                return raw, "raw"
            return raw.splitlines()[-1] + b"\nRaw output artifact: " + retain(raw).encode(), "filtered"

        def invoke(args, **kwargs):
            nonlocal replay
            output = b""
            if args[0] == rg or args[1] == "bypass":
                flag, pattern, *files = args[1:] if args[0] == rg else args[3:]
                if pattern == "--":
                    pattern = files.pop(0)
                rows = []
                for name in files:
                    for number, line in enumerate((kwargs["cwd"] / name).read_text().splitlines(), 1):
                        if pattern in line:
                            prefix = f"{name}:" if flag == "-nH" else ""
                            rows.append(f"{prefix}{number}:{line}\n")
                replay = "".join(rows).encode()
                return subprocess.CompletedProcess(args, 0 if rows else 1, replay, b"")
            if args[1] == "rg":
                output = b"rtk recall 1234567890abcdef"
            if args[1] == "recall":
                output = transform(replay)
            return subprocess.CompletedProcess(args, 0, output, b"")

        rg = Path("/fixture/rg")
        replay = b""
        for transform, expected in (
            (lambda data: data, True),
            (lambda data: b"", False),
            (lambda data: data.replace(b"middle marker", b"changed value"), False),
            (lambda data: data.split(b"\n", 1)[1], False),
            (lambda data: b"".join(reversed(data.splitlines(keepends=True))), False),
        ):
            with (
                self.subTest(transform=transform),
                TemporaryDirectory() as tmp,
                patch.dict(probe.__globals__, present=present),
                patch.object(subprocess, "run", side_effect=invoke),
            ):
                report = probe("rtk", Path(tmp), rg)
                self.assertEqual(report["passed"], expected)
