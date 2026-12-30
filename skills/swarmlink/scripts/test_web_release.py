import io
import tempfile
import unittest
import zipfile
from pathlib import Path
import web_release as web


class Marketplace(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.source = Path(temp.name)
        for slug in web.CASES:
            folder = self.source / slug
            folder.mkdir()
            (folder / "SKILL.md").write_text(
                f"---\nname: {slug}\ndescription: Test {slug}\n---\n\nRead this.\n"
            )
        self.entry = self.source / "swarmlink" / "SKILL.md"

    def build(self):
        return web.build(self.source, "1.0.2")

    def test_repeatable_markdown_only(self):
        helper = self.entry.parent / "scripts"
        helper.mkdir()
        (helper / "run.py").write_text("offline")
        self.entry.write_text(self.entry.read_text() + "[helper](scripts/run.py)")
        data, report = self.build()
        self.assertEqual(report["omitted_offline_files"], ["swarmlink/scripts/run.py"])
        self.assertEqual(data, self.build()[0])
        self.assertEqual(web.verify(data)["files"], 60)
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            self.assertIn(b"offline edition", z.read(web.BASE + "swarmlink/SKILL.md"))

    def test_missing(self):
        self.entry.unlink()
        with self.assertRaises(ValueError):
            self.build()

    def test_unresolved(self):
        self.entry.write_text(self.entry.read_text() + "[broken](missing.md)")
        with self.assertRaises(ValueError):
            self.build()

    def test_shadow_links(self):
        (self.source / "swarmlink" / "shadow.md").symlink_to(self.entry)
        with self.assertRaises(ValueError):
            self.build()

    def test_denies_unexpected_manifest(self):
        data, _ = self.build()
        for extra in ["plugins/swarmlink/hooks/hooks.json", ".mcp.json", "../README.md", "bin/install"]:
            out = io.BytesIO(data)
            with zipfile.ZipFile(out, "a") as z:
                z.writestr(extra, "{}")
            with self.assertRaises(ValueError):
                web.verify(out.getvalue())


class Observations(unittest.TestCase):
    def test_no_false_primary(self):
        rows = [dict(surface=s, status="observed", identity="work", skill="swarmlink",
                     route="native", trace_route="native", tool="get_file", fresh=True,
                     read_only=True, revision=web.REVISION, heading=web.HEADING) for s in web.SURFACES]
        self.assertTrue(web.check_reads(rows)["passed"])
        self.assertEqual(web.check_reads(rows)["primary_verified_on"], [])
        rows[0]["route"] = "primary"
        self.assertFalse(web.check_reads(rows)["passed"])
        rows[0]["trace_route"] = "primary"
        self.assertEqual(web.check_reads(rows)["primary_verified_on"], ["codex-cloud"])
        for k, v in [("fresh", False), ("heading", "old"), ("revision", "main"), ("read_only", False)]:
            self.assertFalse(web.check_reads([{**rows[0], k:v}] + rows[1:])["passed"])

    def test_unverified(self):
        rows = [dict(surface="claude-project", status="auth-blocked")]
        report = web.check_reads(rows)
        self.assertFalse(report["passed"])
        self.assertEqual(report["observations"]["codex-cloud"], "unverified")
        with self.assertRaises(ValueError):
            web.check_reads(rows + rows)

    def test_trigger_results(self):
        rows = [dict(id=key, selected=[skill] if kind in ("positive", "paraphrase") else [],
                     task_ok=True, unintended_calls=0, side_effects=0)
                for key, (skill, kind, _) in web.cases().items()]
        self.assertEqual(len(rows), 134)
        self.assertTrue(web.score(rows)["passed"])
        rows[1]["selected"] = rows[0]["selected"]
        rows[3]["side_effects"] = 1
        rows[4]["unintended_calls"] = 1
        rows[7]["task_ok"] = False
        report = web.score(rows)
        self.assertEqual(len(report["failed_ids"]), 4)
        self.assertEqual(report["by_kind"]["negative"]["selection_errors"], 1)
        with self.assertRaises(ValueError):
            web.score(rows[:-1])
        with self.assertRaises(ValueError):
            web.score(rows[:-1] + [rows[0]])

    def test_capacity(self):
        data = dict(other_active=42, active=["swarmlink"], inactive=["github"], conflicts=[])
        self.assertTrue(web.slots(data)["passed"])
        self.assertEqual(web.slots(data)["slots_needed"], 57)
        self.assertEqual(web.slots({**data, "other_active": 43})["shortfall"], 1)
        self.assertFalse(web.slots({**data, "conflicts": ["stripe"]})["passed"])
        with self.assertRaises(ValueError):
            web.slots({**data, "inactive": ["swarmlink"]})

    def test_claude_validation(self):
        data = dict(valid=True, total_plugin_count=1, plugin_errors=[], plugin_warnings=[])
        self.assertTrue(web.claude(data)["passed"])
        for k, v in [("total_plugin_count", 0), ("plugin_errors", [{}]), ("plugin_warnings", [{}]),
                     ("manifest_error_code", "invalid"), ("valid", False)]:
            self.assertFalse(web.claude({**data, k:v})["passed"])
        with self.assertRaises(ValueError):
            web.claude({})
