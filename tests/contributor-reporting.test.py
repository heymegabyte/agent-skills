"""Offline checks for private reporting and public contribution templates."""

import json
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
PROJECT = "https://github.com/heymegabyte/agent-skills/blob/main/"
CONTACT = "hey@megabyte.space"


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


class ContributorReporting(unittest.TestCase):
    def test_security_policy_covers_shipped_components(self):
        text = read("SECURITY.md")
        for term in [CONTACT, "claude-skills security", "48 hours", "7.x", "hooks", "MCP", "scripts", "credentials"]:
            self.assertIn(term, text)
        self.assertNotIn("not executable code", text)

    def test_conduct_contact_and_privacy(self):
        text = read("CODE_OF_CONDUCT.md")
        self.assertIn(CONTACT, text)
        self.assertIn("privately", text)
        self.assertIn("Contributor Covenant", text)

    def test_public_templates_route_sensitive_reports_first(self):
        for name in ["ISSUE_TEMPLATE/bug_report.md", "ISSUE_TEMPLATE/skill_request.md", "pull_request_template.md"]:
            with self.subTest(name=name):
                text = read(".github/" + name)
                if name.startswith("ISSUE_TEMPLATE"):
                    start, header, text = text.split("---\n", 2)
                    self.assertEqual(start, "")
                    fields = yaml.safe_load(header)
                    for key in ("name", "about", "labels"):
                        self.assertTrue(fields[key].strip())
                notice = text.strip().split("\n\n", 1)[0]
                self.assertIn(PROJECT + "SECURITY.md", notice)
                self.assertIn("credentials", notice)
                self.assertIn("private", notice)
                self.assertNotIn("Generated with", text)

    def test_contributions_request_evidence_across_clients(self):
        bug = read(".github/ISSUE_TEMPLATE/bug_report.md")
        for term in ("client", "version", "operating system", "reproduce", "expect", "observed"):
            self.assertIn(term, bug.lower())
        request = read(".github/ISSUE_TEMPLATE/skill_request.md")
        for term in (PROJECT + "_router.md", "near miss", "success", "prompt"):
            self.assertIn(term, request.lower())
        self.assertNotIn("01-14", request)
        pull = read(".github/pull_request_template.md")
        self.assertIn(PROJECT + "CONTRIBUTING.md", pull)
        self.assertIn("skipped", pull.lower())

    def test_registry_guidance_matches_the_current_stack(self):
        npm = json.loads(read("package.json"))
        self.assertEqual(npm["description"], json.loads(read("jsr.json"))["description"])
        self.assertTrue({"react", "vite"}.issubset(npm["keywords"]))
        self.assertNotIn("angular", npm["keywords"])

    def test_distribution_includes_reporting_and_license(self):
        npm = json.loads(read("package.json"))
        jsr = json.loads(read("jsr.json"))
        self.assertEqual(npm["license"], "SEE LICENSE IN LICENSE")
        for files in (npm["files"], jsr["publish"]["include"]):
            for doc in ("SECURITY.md", "LICENSE"):
                self.assertEqual(files.count(doc), 1)
                self.assertTrue((ROOT / doc).is_file())


if __name__ == "__main__":
    unittest.main()
