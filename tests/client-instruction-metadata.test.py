"""Check client selection metadata independently of the shared policy block."""

import json
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def header(path):
    start, fields, _ = read(path).split("---\n", 2)
    if start:
        raise ValueError(f"Expected YAML frontmatter at the start of {path}")
    return yaml.safe_load(fields)


class ClientInstructions(unittest.TestCase):
    def test_compatibility_titles(self):
        variants = {item["path"]: item["tool"] for item in json.loads(read("platforms.json"))["variants"]}
        for path in [".clinerules", ".cursorrules", ".windsurfrules"]:
            with self.subTest(path=path):
                client = variants[path].removesuffix(" (legacy)")
                self.assertEqual(read(path).splitlines()[0], f"# Emdash Skills for {client}")

    def test_auto_steering_has_selection_metadata(self):
        path = Path(".kiro/steering/emdash-skills.md")
        fields = header(path)
        self.assertEqual(fields["inclusion"], "auto")
        self.assertEqual(fields.get("name"), path.stem)
        self.assertIn("Cloudflare Workers", fields.get("description", ""))

    def test_devin_skill_identity(self):
        path = Path(".devin/skills/emdash/SKILL.md")
        fields = header(path)
        self.assertEqual(fields["name"], path.parent.name)
        self.assertTrue(fields["description"].strip())

    def test_goose_recipe_references_are_in_the_instructions(self):
        recipe = yaml.safe_load(read(".goose/recipes/emdash-skills.yaml"))
        for field in ("title", "description", "instructions"):
            self.assertTrue(recipe.get(field, "").strip(), field)
        self.assertNotIn("context_files", recipe)
        for path in ("CONVENTIONS.md", "_router.md", "SKILL_PROFILES.md"):
            self.assertIn(path, recipe["instructions"])
            self.assertTrue((ROOT / path).is_file(), path)

    def test_other_project_rule_modes(self):
        self.assertIs(header(".cursor/rules/emdash-skills.mdc")["alwaysApply"], True)
        self.assertEqual(header(".windsurf/rules/emdash-skills.md")["trigger"], "always_on")
        self.assertEqual(header(".augment/rules/emdash-skills.md")["type"], "always_apply")
        self.assertEqual(header(".github/instructions/emdash-skills.instructions.md")["applyTo"], "**")


if __name__ == "__main__":
    unittest.main()
