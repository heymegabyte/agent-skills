"""Exercise fixture discovery without installing Semgrep."""

import json
import re
import shutil
import subprocess
import sys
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
        helper = RUNNER.with_name("verify.py")
        shutil.copyfile(helper, self.root / "verify.py")
        (self.root / "fixtures").mkdir()
        self.tools = self.root / "tools"
        self.tools.mkdir()
        for tool in ("dirname",):
            (self.tools / tool).symlink_to(shutil.which(tool))
        (self.tools / "python3").symlink_to(sys.executable)
        self.engine = self.tools / "semgrep"
        self.engine.write_text(
            """#!/bin/sh
printf '%s\\n' "$*" >> calls
case "$1" in
  --version) printf '1.165.0\\n'; exit 0 ;;
esac
for arg do
  case "$arg" in
    *.yaml|*.yml) config=$arg ;;
  esac
done
if [ -f "$config.json" ]; then
  while IFS= read -r line; do printf '%s\\n' "$line"; done < "$config.json"
fi
case "$config" in first.yaml) exit "$FAIL" ;; esac
"""
        )
        self.engine.chmod(0o700)
        self.pair("first.yaml")

    def pair(self, filename):
        name = Path(filename).stem
        (self.root / filename).write_text(f"rules:\n  - id: {name}\n")
        (self.root / "fixtures" / (name + ".ts")).write_text(f"// ruleid: {name}\nbad()\n// ok: {name}\ngood()\n")

        fixture = self.root / "fixtures" / (name + ".ts")
        match = {"expected_lines": [2], "reported_lines": [2]}
        check = {"passed": True, "errors": [], "matches": {str(fixture.resolve()): match}}
        report = {
            "config_missing_tests": [],
            "config_with_errors": [],
            "results": {filename: {"checks": {name: check}}},
        }
        (self.root / (filename + ".json")).write_text(json.dumps(report) + "\n")

    def verify(self, expected, fail=0):
        result = subprocess.run(
            ["/bin/bash", self.root / "verify.sh"],
            env={"PATH": str(self.tools), "FAIL": str(fail), "LC_ALL": "C"},
            capture_output=True,
            text=True,
            timeout=10,
        )
        self.assertEqual(result.returncode, expected, result.stderr)
        return result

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

    def test_annotation_without_example(self):
        fixture = self.root / "fixtures/first.ts"
        fixture.write_text(fixture.read_text().replace("good()", "// no example"))
        self.verify(1)

    def test_linked_fixture(self):
        fixture = self.root / "fixtures/first.ts"
        fixture.rename(self.root / "other.ts")
        fixture.symlink_to("../other.ts")
        self.verify(1)

    def test_second_rule_needs_both_annotations(self):
        with (self.root / "first.yaml").open("a") as config:
            config.write("  - id: another\n")
        with (self.root / "fixtures/first.ts").open("a") as fixture:
            fixture.write("// ruleid: another\nbad()\n")
        self.verify(1)

    def test_success_exit_requires_actual_evidence(self):
        path = self.root / "first.yaml.json"
        original = path.read_text()
        for text in ("", "{}", "not JSON", original.replace('"passed": true', '"passed": false, "passed": true')):
            with self.subTest(text=text):
                path.write_text(text + "\n")
                self.verify(1)

    def test_reports_must_match_annotations_and_identity(self):
        path = self.root / "first.yaml.json"
        original = path.read_text()
        for old, new in (
            ('"first.yaml"', '"other.yaml"'),
            ('"first":', '"other":'),
            ("first.ts", "other.ts"),
            ('"passed": true', '"passed": 1'),
            ('"errors": []', '"errors": ["error"]'),
            ('"config_missing_tests": []', '"config_missing_tests": ["first.yaml"]'),
            ('"config_with_errors": []', '"config_with_errors": ["first.yaml"]'),
            ('"reported_lines": [2]', '"reported_lines": [4]'),
            ("[2]", "[4]"),
            ("[2]", "[]"),
            ("[2]", "[2, 2]"),
        ):
            with self.subTest(change=new):
                changed = original.replace(old, new)
                self.assertNotEqual(original, changed)
                path.write_text(changed)
                self.verify(1)

    def test_shipped_rules_remain_present(self):

        configs = [p for p in RUNNER.parent.iterdir() if p.suffix in (".yaml", ".yml")]
        found = {rule for p in configs for rule in re.findall(r"^ +- id: (\S+)", p.read_text(), re.M)}
        required = {
            "theme-bash-masked-check",
            "theme-react-inline-style-drop",
            "theme-json-render-unvalidated-cast",
            "theme-render-unchecked-input",
            "theme-tools-stale-tarball-pin",
            "theme-transient-prefix-name",
            "theme-react-unstable-key",
        }
        self.assertFalse(required - found)


if __name__ == "__main__":
    unittest.main()
