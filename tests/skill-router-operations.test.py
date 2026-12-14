"""Verify explicit operations requests against the real, offline skill catalog."""

import importlib.util
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]
MCP = "mcp-estate-control-plane"
FLEET = "openclaw-integration"
VERDICT = "paperclip-stage-verdict"
OPS = "paperclip-operations"
SKILLS = {MCP, FLEET, VERDICT, OPS}


class OperationsRouting(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.project = directory.name
        env = patch.dict(os.environ, {
            "AGENT_SKILLS_ROOT": str(ROOT),
            "AGENT_SKILLS_STATE_ROOT": str(Path(self.project) / "state"),
            "AGENT_SKILLS_TELEMETRY_PATH": "",
            "EMDASH_ROUTER_BUDGET": "54000",
        })
        env.start()
        self.addCleanup(env.stop)
        spec = importlib.util.spec_from_file_location("router", ROOT / "bin/skill-router.py")
        self.router = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.router)

    def test_direct_requests(self):
        for skill, prompt in [
            (MCP, "Audit the Cloudflare MCP portal."),
            (MCP, "Review our MCP inventory."),
            (OPS, "Run the existing Paperclip CEO autonomously for 24 hours."),
            (OPS, "Resume a CEO campaign in Paperclip."),
            (OPS, "Verify Paperclip company routing."),
            (OPS, "Reconcile Paperclip issue sync."),
            (FLEET, "Diagnose the OPENCLAW fleet."),
            (FLEET, "Check OpenClaw skill loading."),
            (VERDICT, "Submit a Paperclip stage verdict."),
            (VERDICT, "Verify the Paperclip review decision."),
        ]:
            for budget in (54000, 200000):
                self.router.DEFAULT_BUDGET_TOKENS = budget
                with self.subTest(prompt=prompt, budget=budget):
                    result = self.router.cmd_route(prompt, self.project, offline=True)
                    matches = {entry["id"] for entry in result["selected"]
                               if entry["reason"] == "trigger-match"}
                    self.assertEqual(matches & SKILLS, {skill})
                    self.assertIn(skill, result["shortlist"])

    def test_vendor_skill_survives_repeated_refresh(self):
        spec = importlib.util.spec_from_file_location("links", ROOT / "control-plane/skill_links.py")
        links = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(links)
        home = Path(self.project)
        roots = [home / path / "skills" for path in
                 (".codex", ".agents", ".claude", ".config/opencode", ".openclaw")]
        for target in roots:
            (target / "paperclip").mkdir(parents=True)
            (target / "paperclip/SKILL.md").write_text("vendor")
        account = home / "alternate-claude"
        alternate = account / "skills"
        alternate.mkdir(parents=True)
        (alternate / "paperclip").symlink_to(roots[0] / "paperclip")
        (alternate / OPS).symlink_to(home / "owner-override")
        (home / ".claw-router").mkdir()
        (home / ".claw-router/config.json").write_text(json.dumps({
            "accounts": [{"provider": "claude", "configDir": str(account)}]
        }))
        links.synchronize(ROOT, home)
        self.assertEqual((alternate / "paperclip").readlink(), roots[0] / "paperclip")
        self.assertEqual((alternate / OPS).readlink(), home / "owner-override")
        self.assertEqual(links.synchronize(ROOT, home)["linksAdded"], 0)
        for target in roots:
            self.assertEqual((target / "paperclip/SKILL.md").read_text(), "vendor")
            self.assertEqual((target / OPS).resolve(), ROOT / OPS)

    def test_adjacent_requests(self):
        for prompt in [
            "Build an MCP tool for the calendar.",
            "Write a blog post about OpenClaw.",
            "Summarize the Paperclip issue backlog.",
            "Review the customer portal and approve the release.",
        ]:
            for budget in (54000, 200000):
                self.router.DEFAULT_BUDGET_TOKENS = budget
                with self.subTest(prompt=prompt, budget=budget):
                    result = self.router.cmd_route(prompt, self.project, offline=True)
                    for entry in result["selected"]:
                        if entry["id"] in SKILLS:
                            self.assertTrue(entry["reason"].startswith("lexical-bm25"), entry)

    def test_no_implicit_pack_or_project_activation(self):
        catalog = {item["id"]: item for item in self.router.discover_skills()}
        for key in SKILLS:
            with self.subTest(skill=key):
                item = catalog[key]
                self.assertEqual(item["priority"], 3)
                self.assertEqual(item["paths"], [])
                self.assertEqual(item["pack"], "")


if __name__ == "__main__":
    unittest.main()
