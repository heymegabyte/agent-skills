"""Verify explicit operations requests against the real, offline skill catalog."""

import importlib.util
import json
import os
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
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
        env = patch.dict(
            os.environ,
            {
                "AGENT_SKILLS_ROOT": str(ROOT),
                "AGENT_SKILLS_STATE_ROOT": str(Path(self.project) / "state"),
                "AGENT_SKILLS_TELEMETRY_PATH": "",
                "EMDASH_ROUTER_BUDGET": "54000",
            },
        )
        env.start()
        self.addCleanup(env.stop)
        spec = importlib.util.spec_from_file_location("router", ROOT / "bin/skill-router.py")
        self.router = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.router)

    def test_prompt_preview_keeps_explicit_skills_and_limits_incidental_routes(self):
        for prompt, first in [
            ("Use $stripe and $content-seo to build a website", ["skills/stripe", "23-content-seo"]),
            ("Exceeded skills context budget in Orca", ["skills/orca-coordination"]),
            ("Build a SaaS with theme.tools and json-render", ["15-site-generation"]),
        ]:
            result = self.router.cmd_route(prompt, self.project, offline=True)
            preview = result["prompt_routes"]
            self.assertEqual(preview[:len(first)], first)
            self.assertLessEqual(len(preview), 3)
            self.assertTrue(set(preview) <= {s["id"] for s in result["selected"]})
            self.assertEqual(len(preview), len(set(preview)))

    def test_outcomes_survive_incidental_terms_in_the_preview(self):
        sites = "rules/theme-tools-json-render-site-flow"
        cases = [
            ("Exceeded skill context budget.", "skills/orca-coordination"),
            ("Set up an hourly Git backup with Healthchecks for macos.megabyte.space", "rules/theme-tools-skill-integration"),
            ("Verify the OpenSpec links on Paperclip issues", "skills/paperclip-coordination"),
            ("Check data freshness and inspect the UI visually", "rules/product-outcomes"),
            ("Fix unwired buttons in projectsites.dev", "rules/product-outcomes"),
            ("Build a SaaS using theme.tools and json-render with a Markdown blog", sites),
            ("Create a compact json-render spec with a contact form and newsletter signup", sites),
            ("Create a new site from the qualified theme.tools starter.", sites),
            ("Plan theme.tools sign-in for my site.", sites),
            ("Use theme-tools accounts plan site.", sites),
            ("Configure theme.tools service connections.", sites),
            ("Add Google and GitHub login and Settings to my SaaS.", "21-app-foundation"),
            ("Build a website with json-render and Better Auth.", "rules/website-build-manifest"),
        ]
        for prompt, expected in cases:
            with self.subTest(prompt=prompt):
                result = self.router.cmd_route(prompt, self.project, offline=True)
                preview = result["prompt_routes"]
                self.assertIn(expected, preview)
                self.assertLessEqual(len(preview), 3)
                if expected.startswith("skills/"):
                    self.assertEqual(preview[0], expected)
                self.assertTrue(set(preview) <= {row["id"] for row in result["selected"]})

    def test_operational_near_misses_stay_narrow(self):
        result = self.router.cmd_route(
            "Edit the backup copy, label a paperclip icon and compact a JSON log", self.project, offline=True,
        )
        for route in ("rules/theme-tools-skill-integration", "skills/paperclip-coordination",
                      "rules/theme-tools-json-render-site-flow", "rules/product-outcomes"):
            self.assertNotIn(route, result["prompt_routes"])

    def test_overlapping_website_and_mandatory_triggers(self):
        for budget in (54000, 200000):
            self.router.DEFAULT_BUDGET_TOKENS = budget
            for prompt, target in [
                ("Site generation", "15-site-generation"),
                ("Build a website", "rules/build-validators-manifest"),
                ("Use $cf-integrations-reference for site generation", "28-cf-integrations-reference"),
                ("Deploy", "rules/complete-saas-before-first-review"),
            ]:
                with self.subTest(budget=budget, prompt=prompt):
                    result = self.router.cmd_route(prompt, self.project, offline=True)
                    reasons = {row["id"]: row["reason"] for row in result["selected"]}
                    self.assertLessEqual(result["total_tokens"], budget)
                    self.assertLessEqual(len(result["shortlist"]), 15)
                    self.assertIn(target, result["shortlist"])
                    self.assertEqual(reasons[target], "tier-1 always" if prompt == "Deploy" else "trigger-match")
                    if prompt != "Deploy":
                        self.assertTrue(set(self.router.SITE_RECOVERY).issubset(result["shortlist"]))

    def test_shared_literals_and_explicit_names_in_both_profiles(self):
        declarations = {}
        cases = {}
        for item in self.router.discover_skills():
            if item["type"] == "skill":
                cases["$" + item["name"]] = {item["id"]}
            for phrase in item["triggers"]:
                if "{" not in phrase:
                    declarations.setdefault(phrase.strip().lower(), set()).add(item["id"])
        cases.update({phrase: ids for phrase, ids in declarations.items() if len(ids) > 1})
        self.assertIn("site generation", cases)
        self.assertIn("$site-generation", cases)
        with closing(sqlite3.connect(":memory:")) as conn:
            self.router.cmd_sync_metadata(quiet=True, snapshot=conn)
            for budget in (54000, 200000):
                self.router.DEFAULT_BUDGET_TOKENS = budget
                for prompt, expected in cases.items():
                    with self.subTest(prompt=prompt, budget=budget):
                        result = self.router._route_snapshot(
                            conn, prompt, self.project, False, "", "", None, "initial", True
                        )
                        shown = set(result["shortlist"])
                        deferred = set(result["deferred_references"])
                        selected = {row["id"] for row in result["selected"]}
                        self.assertLessEqual(result["total_tokens"], budget)
                        self.assertFalse(result["dependency_errors"])
                        self.assertLessEqual(len(result["shortlist"]), 15)
                        self.assertTrue(shown <= selected)
                        self.assertFalse(deferred & selected)
                        self.assertTrue(deferred <= set(result["dropped_for_budget"]))
                        if budget == 200000 or prompt.startswith("$"):
                            self.assertFalse(expected - shown)
                        else:
                            self.assertTrue(expected & shown)
                            self.assertFalse(expected - shown - deferred)

    def test_direct_requests(self):
        for skill, prompt in [
            (MCP, "Audit the Cloudflare MCP portal."),
            (MCP, "Review our MCP inventory."),
            (OPS, "Run the existing Paperclip CEO autonomously for 24 hours."),
            (OPS, "Resume a CEO campaign in Paperclip."),
            (OPS, "Keep the CEO on Paperclip advancing every active project."),
            (OPS, "Reconcile Paperclip rolling goals across projects."),
            (OPS, "Accelerate Paperclip UI delivery using approved designs."),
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
                    matches = {entry["id"] for entry in result["selected"] if entry["reason"] == "trigger-match"}
                    self.assertEqual(matches & SKILLS, {skill})
                    self.assertIn(skill, result["shortlist"])

    def test_vendor_skill_survives_repeated_refresh(self):
        spec = importlib.util.spec_from_file_location("links", ROOT / "control-plane/skill_links.py")
        links = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(links)
        home = Path(self.project)
        roots = [home / path / "skills" for path in (".codex", ".agents", ".claude", ".config/opencode", ".openclaw")]
        for target in roots:
            (target / "paperclip").mkdir(parents=True)
            (target / "paperclip/SKILL.md").write_text("vendor")
        account = home / "alternate-claude"
        alternate = account / "skills"
        alternate.mkdir(parents=True)
        (alternate / "paperclip").symlink_to(roots[0] / "paperclip")
        (alternate / OPS).symlink_to(home / "owner-override")
        (home / ".claw-router").mkdir()
        (home / ".claw-router/config.json").write_text(
            json.dumps({"accounts": [{"provider": "claude", "configDir": str(account)}]})
        )
        sources = json.loads((ROOT / ".claude-plugin/plugin.json").read_text())["skills"]
        self.assertEqual(links.synchronize(ROOT, home)["skills"], len(sources))
        for target in [*roots, alternate]:
            for source in sources:
                path = ROOT / source
                if path.name == "paperclip" or (target == alternate and path.name == OPS):
                    continue
                self.assertEqual((target / path.name).resolve(), path)
            self.assertTrue((target / "orca-coordination/references/run.md").is_file())
        self.assertEqual((alternate / "paperclip").readlink(), roots[0] / "paperclip")
        self.assertEqual((alternate / OPS).readlink(), home / "owner-override")
        self.assertEqual(links.synchronize(ROOT, home)["linksAdded"], 0)
        for target in roots:
            self.assertEqual((target / "paperclip/SKILL.md").read_text(), "vendor")
            self.assertEqual((target / OPS).resolve(), ROOT / OPS)
            self.assertTrue((target / OPS / "references/rolling-goals.md").is_file())

    def test_adjacent_requests(self):
        for prompt in [
            "Build an MCP tool for the calendar.",
            "Write a blog post about OpenClaw.",
            "Summarize the Paperclip issue backlog.",
            "Improve UI delivery speed for our product design team.",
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
