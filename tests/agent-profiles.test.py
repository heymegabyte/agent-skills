"""Run with python3 tests/agent-profiles.test.py (requires PyYAML)."""

from functools import lru_cache
import re
import unittest
from pathlib import Path

import yaml


ROOT = Path(__file__).resolve().parents[1]
PROFILES = sorted((ROOT / "agents").glob("*.md"))


@lru_cache(maxsize=None)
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

    def test_local_guide_paths(self):
        for path in PROFILES:
            with self.subTest(agent=path.stem):
                _, body = parse(path)
                for ref in re.findall(r"\b(?:rules|skills|bin|control-plane)/[\w./-]+\.(?:md|ts|sh|mjs)\b", body):
                    self.assertTrue((ROOT / ref).is_file(), ref)


if __name__ == "__main__":
    unittest.main()
