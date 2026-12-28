"""Exercise operational rule metadata and phrase selection offline."""

import os
import runpy
import sqlite3
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
with patch.dict(os.environ, AGENT_SKILLS_ROOT=str(ROOT)):
    ROUTER = runpy.run_path(str(ROOT / "bin/skill-router.py"))

from skill_metadata import decode_header  # noqa: E402

CASES = {
    "CHANGELOG": ("core", None),
    "agent-provider-policy": ("core", "Explain the agent provider policy."),
    "cloudflare-native-provisioning": ("infra", "Provision Cloudflare resources."),
    "fleet-secret-handling": ("infra", "Review fleet secret handling."),
    "infisical-profile-topology": ("infra", "Show Infisical profile topology."),
    "machine-recovery-repo": ("infra", "Update the recovery runbook."),
    "paperclip-openclaw-agentskills-synergy": ("infra", "Review Paperclip and OpenClaw integration."),
    "split-work-into-ledger": ("core", "Split work into the ledger."),
    "verify-against-source-of-truth": ("testing", "Verify against the source of truth."),
    "workstation-shared-provisioning-policy": ("infra", "Check workstation provisioning."),
}


class OperationsRouting(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = sqlite3.connect(":memory:")
        cls.addClassCleanup(cls.db.close)
        cls.db.executescript(ROUTER["SCHEMA"])
        ROUTER["publish_index"](cls.db, ROUTER["discover_skills"](), {})

    def test_scopes(self):
        packs = ROUTER["all_packs"]()
        for name, (pack, _) in CASES.items():
            with self.subTest(name=name):
                sid = f"rules/{name}"
                path = ROOT / f"{sid}.md"
                lines = path.read_text(encoding="utf-8").splitlines()
                self.assertEqual(lines[0], "---")
                fields = decode_header(path, lines[1:lines.index("---", 1)])
                self.assertNotIn("paths", fields)
                self.assertEqual(fields["priority"], 3)
                self.assertEqual(fields["pack"], pack)
                self.assertEqual([key for key, members in packs.items() if sid in members], [pack])
                if name == "CHANGELOG":
                    self.assertEqual(fields["triggers"], [])

    def test_phrases(self):
        scope = {f"rules/{name}" for name in CASES}
        for name, (_, prompt) in CASES.items():
            if prompt:
                with self.subTest(name=name):
                    matched = ROUTER["match_triggers"](prompt, self.db)
                    self.assertEqual(scope.intersection(matched), {f"rules/{name}"})
        for prompt in ("Review ledger colors and a customer profile.", "Summarize the changelog.",
                       "Compare providers for a storefront.", "Verify the page and edit the header."):
            with self.subTest(prompt=prompt):
                self.assertFalse(scope.intersection(ROUTER["match_triggers"](prompt, self.db)))


if __name__ == "__main__":
    unittest.main()
