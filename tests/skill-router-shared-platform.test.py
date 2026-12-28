import importlib.util
import json
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location("skill_router", Path(__file__).parents[1] / "bin" / "skill-router.py")
router = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(router)


class SharedPlatformFingerprintTest(unittest.TestCase):
    def test_emits_platform_concerns_from_dependencies(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            root.joinpath("package.json").write_text(
                json.dumps(
                    {
                        "dependencies": {
                            "@ag-ui/core": "1.0.0",
                            "better-auth": "1.0.0",
                            "@remotion/player": "4.0.0",
                            "@theme.tools/ui": "1.0.0",
                        }
                    }
                )
            )
            concerns = set(router.cmd_fingerprint(directory)["concerns"])
            self.assertTrue(
                {"agent-ui", "identity-knowledge-integrations", "content-media", "shared-platform"} <= concerns
            )
            self.assertTrue(router.path_match(["concern:agent-ui"], {"concerns": list(concerns)}))
            self.assertTrue(router.path_match(["concern:shared-platform"], {"concerns": list(concerns)}))
            self.assertTrue(
                router.path_match(["concern:identity-knowledge-integrations"], {"concerns": list(concerns)})
            )
            self.assertTrue(router.path_match(["concern:content-media"], {"concerns": list(concerns)}))

    def test_shared_packages_supply_specific_concerns(self):
        cases = {
            "agent-ui": "agent-ui",
            "auth": "identity-knowledge-integrations",
            "integrations": "identity-knowledge-integrations",
            "kb": "identity-knowledge-integrations",
            "blog": "content-media",
            "media-video": "content-media",
            "telemetry": "observability",
        }
        with tempfile.TemporaryDirectory() as directory:
            manifest = Path(directory) / "package.json"
            for scope in ("@theme.tools", "@theme-tools"):
                for package, concern in cases.items():
                    with self.subTest(scope=scope, package=package):
                        manifest.write_text(json.dumps({"devDependencies": {f"{scope}/{package}": "workspace:*"}}))
                        fp = router.cmd_fingerprint(directory)
                        self.assertTrue(router.path_match(["concern:" + concern], fp))
                        self.assertIn("shared-platform", fp["concerns"])
                        self.assertEqual(fp["has_auth"], package == "auth")
            for name in ("@other/agent-ui", "@theme.tools/agent-ui-preview", "@theme-tools/agent-ui/sub"):
                manifest.write_text(json.dumps({"dependencies": {name: "*"}}))
                self.assertNotIn("agent-ui", router.cmd_fingerprint(directory)["concerns"])

    def test_valid_sibling_and_duplicate_signals(self):
        with tempfile.TemporaryDirectory() as directory:
            manifest = Path(directory) / "package.json"
            deps = {"@theme.tools/auth": "*", "better-auth": "*"}
            for fields in (
                {"dependencies": deps, "devDependencies": None},
                {"devDependencies": deps, "dependencies": []},
            ):
                manifest.write_text(json.dumps(fields))
                fp = router.cmd_fingerprint(directory)
                self.assertTrue(fp["has_auth"])
                self.assertEqual(fp["concerns"].count("identity-knowledge-integrations"), 1)

    @patch.dict(router.os.environ, AGENT_SKILLS_TELEMETRY_PATH="")
    def test_real_catalog_selects_agent_ui_for_thin_consumer(self):
        root = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as directory, closing(sqlite3.connect(":memory:")) as conn:
            with patch.multiple(router, PLUGIN_DIR=root, PACKS_DIR=root / "_packs", PROJECTS_DIR=Path(directory)):
                router.cmd_sync_metadata(quiet=True, snapshot=conn)
                manifest = Path(directory) / "package.json"
                for package, expected in (("ui", False), ("agent-ui", True)):
                    manifest.write_text(json.dumps({"dependencies": {"@theme.tools/" + package: "*"}}))
                    for budget in (54000, 200000):
                        with (
                            self.subTest(package=package, budget=budget),
                            patch.object(router, "DEFAULT_BUDGET_TOKENS", budget),
                        ):
                            result = router._route_snapshot(conn, "", directory, False, "", "", None, "initial", True)
                            reasons = {entry["id"]: entry["reason"] for entry in result["selected"]}
                            reason = reasons.get("rules/platform-agent-ui", "")
                            self.assertEqual(reason.startswith("path-match"), expected, reasons)


if __name__ == "__main__":
    unittest.main()
