"""Run the shipped entry points against local stand-ins for provider and browser."""

import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SINGLE = ROOT / "scripts/gpt4o-vision-analyze.sh"
BATCH = ROOT / "scripts/visual-tdd-loop.sh"

FAKE = r"""#!/usr/bin/env python3
import json, os, struct, sys, zlib
from pathlib import Path
args = sys.argv[1:]
mode = os.getenv("MODE")
with open(os.environ["TRACE"], "a") as log:
    print(Path(sys.argv[0]).name, file=log)
if sys.argv[0].endswith("npx"):
    assert args[:3] == ["--no-install", "playwright", "screenshot"]
    if mode == "missing":
        sys.exit(0)
    if mode == "broken":
        sys.exit(9)
    w, h = map(int, next(s for s in args if s.startswith("--viewport-size=")).split("=")[1].split(","))
    if mode == "wrong-size":
        w = 10
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 0, 0, 0, 0))
    Path(args[-1]).write_bytes(png + chunk(b"IDAT", zlib.compress(bytes((w+1)*h))) + chunk(b"IEND", b""))
else:
    assert not os.environ.get("OPENAI_API_KEY")
    assert args[0] == "exec" and "--ephemeral" in args and "read-only" in args
    assert 'forced_login_method="chatgpt"' in args
    assert Path(args[args.index("--image")+1]).is_file()
    schema = json.loads(Path(args[args.index("--output-schema")+1]).read_text())
    assert set(schema["required"]) == set(schema["properties"])
    if mode == "provider":
        sys.exit(7)
    result = dict(score=8 if mode == "low" else 10, issues=[], summary="Capture inspected",
                  accessibility=dict(contrast_ok=None, touch_targets_ok=None, focus_visible=None), brand_consistent=None)
    if mode == "issues":
        result["issues"] = [dict(severity="high", element="card", description="overflow", evidence="clipped", fix="wrap")]
    if mode == "bad":
        result["issues"] = [{}]
    if mode == "invalid":
        result["score"] = True
    if mode == "contrast":
        result["accessibility"]["contrast_ok"] = False
    Path(args[args.index("--output-last-message")+1]).write_text(json.dumps(result))
    print("provider chatter")
"""


class Review(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        for command in ("npx", "codex"):
            tool = self.root / command
            tool.write_text(FAKE)
            tool.chmod(0o700)
        self.trace = self.root / "trace"
        self.env = {
            "PATH": f"{self.root}:{os.environ['PATH']}",
            "TMPDIR": str(self.root),
            "HOME": str(self.root),
            "TRACE": str(self.trace),
        }
        self.url = "https://example.invalid"

    def call(self, *args, mode="ok"):
        return subprocess.run(
            ["bash", *args], cwd=self.root, text=True, capture_output=True, env=dict(self.env, MODE=mode), timeout=30
        )

    def test_complete_round(self):
        result = self.call(BATCH, self.url, "1")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.trace.read_text().splitlines(), ["npx"] * 6 + ["codex"] * 6)

    def test_single_and_failed_reviews(self):
        self.env["OPENAI_API_KEY"] = "synthetic"
        image = self.root / "test capture.png"
        subprocess.run(
            ["npx", "--no-install", "playwright", "screenshot", "--viewport-size=20,30", self.url, image],
            env=self.env,
            check=True,
        )
        result = self.call(SINGLE, image, "Inspect alignment", "low")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(json.loads(result.stdout)["score"], 10)
        for mode in ("bad", "invalid", "provider"):
            with self.subTest(mode=mode):
                result = self.call(SINGLE, image, mode=mode)
                self.assertNotEqual(result.returncode, 0)
                self.assertFalse(result.stdout)

    def test_failed_round(self):
        for mode in ("broken", "missing", "wrong-size", "low", "issues", "contrast", "bad"):
            with self.subTest(mode=mode):
                result = self.call(BATCH, self.url, "1", mode=mode)
                self.assertNotEqual(result.returncode, 0, result.stderr)

    def test_bad_input(self):
        for args in [(BATCH, self.url, "0"), (BATCH, "file:///tmp"), (SINGLE, "missing.png")]:
            self.assertNotEqual(self.call(*args).returncode, 0)
        self.assertFalse(self.trace.exists())


if __name__ == "__main__":
    unittest.main()
