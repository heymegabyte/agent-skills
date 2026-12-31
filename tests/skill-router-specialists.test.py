"""Exercise the actual rule parser and phrase matcher without touching installed indexes."""

import importlib.util
import json
import sqlite3
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("skill_router", ROOT / "bin/skill-router.py")
router = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(router)

CASES = {
    "cloudflare-code-mode-mcp": ("Use Cloudflare Code Mode to inspect Workers", "Set up a Cloudflare Worker"),
    "parallel-multi-swarm-orchestration": ("Plan a parallel delivery", "Update the account page"),
    "repo-freshness-before-work": ("Is this a stale clone?", "Clone this product"),
    "semgrep-continuous-custom-rules": ("Write a Semgrep rule", "Write a CSS rule"),
    "theme-tools-compact-json": ("Generate a compact json-render spec", "Compact this JSON log"),
    "theme-tools-json-render-site-flow": ("Generate a website from JSON", "Generate a JSON response"),
    "website-contact-and-newsletter": ("Wire the newsletter signup", "Draft our newsletter"),
}


class SpecialistRoutes(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.execute("CREATE TABLE skills(id, triggers)")
        for name in CASES:
            header, _ = router.parse_frontmatter((ROOT / "rules" / (name + ".md")).read_text())
            self.db.execute("INSERT INTO skills VALUES (?,?)", (name, json.dumps(header["triggers"])))

    def test_code_mode_preserves_portal_boundary(self):
        header, _ = router.parse_frontmatter((ROOT / "skills/cloudflare-portal/SKILL.md").read_text())
        self.db.execute("INSERT INTO skills VALUES (?,?)", ("portal", json.dumps(header["triggers"])))
        self.assertCountEqual(
            router.match_triggers("Use Cloudflare Code Mode", self.db),
            ["portal", "cloudflare-code-mode-mcp"],
        )
        self.assertEqual(router.match_triggers("Connect the Cloudflare MCP portal", self.db), ["portal"])
        self.assertEqual(router.match_triggers("Use the Cloudflare API MCP", self.db), ["cloudflare-code-mode-mcp"])

    def test_freshness_preserves_work_and_respects_scope(self):
        text = (ROOT / "rules/repo-freshness-before-work.md").read_text()
        self.assertNotRegex(text, r"origin/main|git (?:reset|clean|restore|rebase|stash)\b|discard")
        for term in (
            "git branch --show-current",
            "git ls-remote --symref",
            "git status --porcelain",
            "git merge --ff-only",
            "git worktree add --detach",
            "generated",
            "unpublished",
            "offline",
            "review-only",
            "diverged",
            "verified target",
        ):
            self.assertIn(term, text)
        self.assertLess(text.index("review-only"), text.index("git fetch"))

    def test_specialists(self):
        for name, (positive, negative) in CASES.items():
            with self.subTest(rule=name):
                self.assertIn(name, router.match_triggers(positive, self.db))
                self.assertNotIn(name, router.match_triggers(negative, self.db))

    def test_shared_trigger_and_specific_context(self):
        prompt = "Create a compact json-render spec with a contact form and newsletter signup."
        self.assertCountEqual(
            router.match_triggers(prompt, self.db),
            [
                "theme-tools-compact-json",
                "theme-tools-json-render-site-flow",
                "website-contact-and-newsletter",
            ],
        )


if __name__ == "__main__":
    unittest.main()
