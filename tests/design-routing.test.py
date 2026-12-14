"""Exercise the catalog's trigger stage without contacting an embedding provider."""

import importlib.util
import sqlite3
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("skill_router", ROOT / "bin/skill-router.py")
router = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(router)

CASES = {
    "cinematic-hud-standard": ("design", "cinematic HUD"),
    "dogfood-theme-tools-main-and-logo-registry": ("website-build", "master site template"),
    "embarrassingly-easy-to-use": ("design", "simplify onboarding"),
    "google-maps-panels": ("website-build", "contact page map"),
    "inline-editing": ("design", "inline editing"),
    "interconnectedness": ("polish", "orphaned code"),
    "logo-contrast": ("design", "branding"),
    "logo-generation": ("design", "generate a logo"),
    "nebula-waiting-experience": ("design", "loading screen"),
    "public-front-door": ("frontend", "public homepage"),
    "real-time-data-no-manual-refresh": ("frontend", "stale data"),
    "style-guide-driven-decisions": ("core", "style guide"),
    "supremacy-wars": ("core", "hook incident"),
    "theme-tools-skill-integration": ("core", "theme.tools package"),
}


class DesignRoutingTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = sqlite3.connect(":memory:")
        cls.addClassCleanup(cls.db.close)
        cls.db.executescript(router.SCHEMA)
        router.PLUGIN_DIR = ROOT
        router.PACKS_DIR = ROOT / "_packs"
        router.publish_index(cls.db, router.discover_skills(), {})

    def test_declared_pack_and_unscoped_headers(self):
        packs = router.all_packs()
        for name, (pack, _) in CASES.items():
            with self.subTest(name=name):
                sid = "rules/" + name
                fields, _ = router.parse_frontmatter((ROOT / (sid + ".md")).read_text())
                self.assertEqual([key for key, members in packs.items() if sid in members], [pack])
                self.assertEqual(fields.get("pack"), pack)
                self.assertEqual(fields.get("priority"), 3)
                self.assertNotIn("paths", fields)

    def test_focus_phrases(self):
        for name, (_, phrase) in CASES.items():
            with self.subTest(name=name):
                sid = "rules/" + name
                self.assertIn(sid, router.match_triggers(f"Review {phrase.upper()}.", self.db))
                self.assertNotIn(sid, router.match_triggers(f"pre{phrase}ing", self.db))

    def test_unrelated_work_does_not_trigger_the_reviewed_rules(self):
        group = {"rules/" + name for name in CASES}
        for query in ("Update database migrations", "Inspect the registry", "Fix inline SQL"):
            self.assertFalse(group.intersection(router.match_triggers(query, self.db)))
        registry = "rules/dogfood-theme-tools-main-and-logo-registry"
        for query in ("Read the logo registry", "Inspect theme.tools exports", "Change the favicon"):
            self.assertNotIn(registry, router.match_triggers(query, self.db))


if __name__ == "__main__":
    unittest.main()
