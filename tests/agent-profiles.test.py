"""Run with python3 tests/agent-profiles.test.py (requires PyYAML)."""

import re
import unittest
from functools import cache
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
PROFILES = sorted((ROOT / "agents").glob("*.md"))


@cache
def parse(path):
    start, header, body = path.read_text().split("---\n", 2)
    if start:
        raise ValueError(f"Missing frontmatter in {path}")
    return yaml.safe_load(header), body


class AgentProfiles(unittest.TestCase):
    def test_identity_and_aliases(self):
        self.assertTrue(PROFILES)
        for path in PROFILES:
            with self.subTest(agent=path.stem):
                profile, body = parse(path)
                self.assertEqual(path.resolve().parent, path.parent)
                self.assertEqual(profile["name"], path.resolve().stem)
                self.assertTrue(profile["model"] and profile["description"])
                self.assertIn("rules/agent-provider-policy.md", body)

    def test_skill_routes(self):
        for path in PROFILES:
            with self.subTest(agent=path.stem):
                profile, _ = parse(path)
                skills = profile.get("skills", [])
                self.assertIsInstance(skills, list)
                self.assertEqual(len(skills), len(set(skills)))
                for skill in skills:
                    self.assertRegex(skill, r"^[a-z0-9]+(-[a-z0-9]+)*$")
                    source = ROOT / "skills" / skill / "SKILL.md"
                    self.assertTrue(source.is_file(), skill)
                    self.assertEqual(parse(source)[0]["name"], skill)
                    mirror = ROOT / ".agents" / "skills" / skill / "SKILL.md"
                    self.assertTrue(mirror.is_file(), skill)
                    self.assertEqual(parse(mirror)[0]["name"], skill)

    def test_authority(self):
        for path in PROFILES:
            with self.subTest(agent=path.stem):
                profile, _ = parse(path)
                self.assertNotEqual(profile.get("permissionMode"), "bypassPermissions")
                denied = profile.get("disallowedTools", [])
                if isinstance(denied, str):
                    denied = [tool.strip() for tool in denied.split(",")]
                self.assertIsInstance(denied, list)
                for tool in denied:
                    self.assertRegex(tool, r"^[A-Za-z][A-Za-z0-9_*-]*$")
                if profile["name"] in {"architect", "deploy-verifier"}:
                    self.assertTrue({"Write", "Edit"}.issubset(denied))
                if profile["name"] == "ceo":
                    self.assertIn("mcp__stripe__*", denied)

    def test_budget_role_tools(self):
        for name in ("ceo", "finops", "cost-estimator"):
            with self.subTest(agent=name):
                profile, _ = parse(ROOT / "agents" / (name + ".md"))
                expected = {"Read", "Glob", "Grep", "Agent" if name == "ceo" else "WebFetch"}
                self.assertEqual({s.strip() for s in profile["tools"].split(",")}, expected)
                self.assertEqual(set(profile["allowed-tools"].split()), expected)
                self.assertNotIn("memory", profile)
                if name != "ceo":
                    self.assertEqual(profile["permissionMode"], "plan")
                    denied = {s.strip() for s in profile["disallowedTools"].split(",")}
                    self.assertTrue({"Write", "Edit", "Bash"}.issubset(denied))

    def test_estimator_links_each_meter_to_provider_pricing(self):
        _, body = parse(ROOT / "agents/cost-estimator.md")
        for product in ("workers", "kv", "d1", "r2", "queues", "durable-objects", "workers-ai", "vectorize"):
            with self.subTest(product=product):
                path = product if product == "r2" else product + "/platform"
                self.assertIn(f"(https://developers.cloudflare.com/{path}/pricing/)", body)

    def test_operator_actions_are_scoped_by_surface(self):
        common = {"get_guide", "check_permissions", "start_session", "get_session", "end_session"}
        for name, actions in {
            "browser-operator": {
                "browser_prepare",
                "get_browser_state",
                "browser_navigate",
                "browser_click",
                "browser_type",
                "browser_select",
                "browser_pointer",
            },
            "computer-use-operator": {
                "list_windows",
                "get_window_state",
                "get_accessibility_tree",
                "click",
                "double_click",
                "scroll",
                "drag",
                "type_text",
                "press_key",
                "set_value",
                "verify_state",
            },
        }.items():
            with self.subTest(agent=name):
                profile, _ = parse(ROOT / "agents" / (name + ".md"))
                expected = {"Read"} | {"mcp__cua-driver__" + tool for tool in common | actions}
                self.assertEqual({s.strip() for s in profile["tools"].split(",")}, expected)
                self.assertEqual(set(profile["allowed-tools"].split()), expected)
                self.assertNotIn("memory", profile)
                self.assertTrue({"Write", "Edit", "Bash"}.issubset(profile["disallowedTools"].split(", ")))

    def test_local_guide_paths(self):
        for path in PROFILES:
            with self.subTest(agent=path.stem):
                _, body = parse(path)
                for ref in re.findall(r"\b(?:rules|skills|bin|control-plane)/[\w./-]+\.(?:md|ts|sh|mjs)\b", body):
                    self.assertTrue((ROOT / ref).is_file(), ref)


if __name__ == "__main__":
    unittest.main()
