"""Verify local rule phrases against a full offline router index."""

import os
from pathlib import Path
import runpy
import sqlite3
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
with patch.dict(os.environ, AGENT_SKILLS_ROOT=str(ROOT)):
    ROUTER = runpy.run_path(str(ROOT / "bin/skill-router.py"))

CASES = {
    "ai-seniority": "Act as the principal engineer on this project.",
    "context-spillover": "Check adjacent files for the same issue.",
    "feature-expansion-mandate": "Expand the product feature set beyond the brief.",
    "god-tier-engineering": "Show me advanced engineering patterns for this implementation.",
    "ideal-architecture-loop": "Review the architecture end to end.",
    "predictive-completeness": "Anticipate missing user journeys before delivery.",
    "solo-rituals-eliminated": "Remove solo workflow overhead from this process.",
    "supervisor-skills-index": "Find the right supervisor skill for this job.",
}


class RuleRouting(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = sqlite3.connect(":memory:")
        cls.addClassCleanup(cls.db.close)
        cls.db.executescript(ROUTER["SCHEMA"])
        catalog = ROUTER["discover_skills"]()
        ROUTER["publish_index"](cls.db, catalog, {})
        cls.triggers = {entry["id"]: entry["triggers"] for entry in catalog}
        cls.scope = {"rules/" + name for name in CASES}

    def check_route(self, prompt, expected):
        matches = ROUTER["match_triggers"](prompt, self.db)
        self.assertEqual([name for name in matches if name in self.scope], expected)

    def test_representative_requests(self):
        for name, prompt in CASES.items():
            with self.subTest(name=name):
                self.check_route(prompt, ["rules/" + name])

    def test_distinct_phrases_and_boundaries(self):
        for name in sorted(self.scope):
            phrases = self.triggers[name]
            self.assertGreaterEqual(len(set(phrases)), 2)
            for phrase in phrases:
                with self.subTest(phrase=phrase):
                    owners = [key for key, values in self.triggers.items()
                              for value in values if value.strip().lower() == phrase.lower()]
                    self.assertEqual(owners, [name])
                    self.check_route(f"Please {phrase.upper()}, then {phrase}.", [name])
                    self.check_route(f"x{phrase}y", [])

    def test_unrelated_requests(self):
        self.assertEqual(self.triggers["rules/CHANGELOG"], [])
        for prompt in ["Summarize the changelog.", "Change the title on the product page.",
                       "Review this PR.", "Fix the supervisor dashboard.", "Add a file."]:
            self.check_route(prompt, [])


if __name__ == "__main__":
    unittest.main()
