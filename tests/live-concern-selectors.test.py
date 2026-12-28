"""Exercise catalog selectors against real offline fingerprints."""

import json
import os
import runpy
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
with patch.dict(os.environ, AGENT_SKILLS_ROOT=str(ROOT)):
    router = runpy.run_path(str(ROOT / "bin/skill-router.py"))

BUTTON = "rules/buttons-accommodate-largest-text"
COMPONENT = "rules/theme-tools-canonical-components"
PROVISION = "skills/autonomous-service-provisioning"


class LiveSelectors(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog = {row["id"]: row for row in router["discover_skills"]()}

    def matched(self, *, dependencies=(), marker=None):
        with tempfile.TemporaryDirectory() as directory:
            if dependencies:
                package = {"dependencies": dict.fromkeys(dependencies, "1.0.0")}
                Path(directory, "package.json").write_text(json.dumps(package))
            if marker:
                Path(directory, marker).write_text("{}")
            fingerprint = router["cmd_fingerprint"](directory)
            return {
                key
                for key in (BUTTON, COMPONENT, PROVISION)
                if router["path_match"](self.catalog[key]["paths"], fingerprint)
            }

    def test_frontend(self):
        for deps in [("react", "vite"), ("next",), ("astro",), ("@angular/core",)]:
            with self.subTest(deps=deps):
                self.assertIn(BUTTON, self.matched(dependencies=deps))
        self.assertEqual(self.matched(marker="_brand.json"), {BUTTON, COMPONENT})

    def test_integration_and_shared_dependencies(self):
        self.assertEqual(self.matched(dependencies=("@theme.tools/ui",)), {COMPONENT})
        self.assertEqual(self.matched(dependencies=("@infisical/sdk",)), {PROVISION})

    def test_no_universal_path_match(self):
        self.assertEqual(self.matched(), set())
        self.assertEqual(self.matched(dependencies=("unrelated",)), set())
        self.assertEqual(self.catalog[COMPONENT]["priority"], 1)


if __name__ == "__main__":
    unittest.main()
