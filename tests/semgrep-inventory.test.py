"""Exercise fixture discovery without installing Semgrep."""

import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

RUNNER = Path(__file__).resolve().parents[1] / "semgrep-rules/theme-tools/verify.sh"


class SemgrepInventory(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory(prefix="semgrep inventory ")
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        shutil.copyfile(RUNNER, self.root / "verify.sh")
        (self.root / "fixtures").mkdir()
        self.tools = self.root / "tools"
        self.tools.mkdir()
        for tool in ("awk", "dirname"):
            (self.tools / tool).symlink_to(shutil.which(tool))
        self.engine = self.tools / "semgrep"
        self.engine.write_text(
            '#!/bin/sh\nprintf "%s\\n" "$*" >> calls\ncase "$*" in *first.yaml*) exit "$FAIL" ;; esac\n'
        )
        self.engine.chmod(0o700)
        self.pair("first.yaml")

    def pair(self, filename):
        name = Path(filename).stem
        (self.root / filename).write_text(f"rules:\n  - id: {name}\n")
        (self.root / "fixtures" / (name + ".ts")).write_text(f"// ruleid: {name}\nbad()\n// ok: {name}\ngood()\n")

    def verify(self, expected, fail=0):
        result = subprocess.run(
            ["/bin/bash", self.root / "verify.sh"],
            env={"PATH": str(self.tools), "FAIL": str(fail), "LC_ALL": "C"},
            capture_output=True,
            text=True,
            timeout=10,
        )
        self.assertEqual(result.returncode, expected, result.stderr)

    def test_discovery_and_engine_failure(self):
        self.pair("second.yml")
        self.verify(0)
        (self.root / "calls").unlink()
        self.verify(1, fail=2)
        calls = (self.root / "calls").read_text()
        self.assertIn("--config first.yaml fixtures/first.ts", calls)
        self.assertIn("--config second.yml fixtures/second.ts", calls)

    def test_missing_engine(self):
        self.engine.unlink()
        self.verify(127)

    def test_incomplete_or_ambiguous_inventory(self):
        (self.root / "second.yaml").write_text("rules: []")
        self.verify(1)
        (self.root / "fixtures/first.js").touch()
        self.verify(1)
        self.assertFalse((self.root / "calls").read_text().count("scan "))

    def test_second_rule_needs_both_annotations(self):
        with (self.root / "first.yaml").open("a") as config:
            config.write("  - id: another\n")
        with (self.root / "fixtures/first.ts").open("a") as fixture:
            fixture.write("// ruleid: another\nbad()\n")
        self.verify(1)


if __name__ == "__main__":
    unittest.main()
