"""Verify explicit operations requests against the real, offline skill catalog."""

import importlib.util
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]
MCP = "mcp-estate-control-plane"
FLEET = "openclaw-integration"
VERDICT = "paperclip-stage-verdict"
SKILLS = {MCP, FLEET, VERDICT}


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
