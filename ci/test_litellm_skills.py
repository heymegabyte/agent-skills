import unittest

from litellm_skills import archive, bundles, validate


class CatalogTest(unittest.TestCase):
    def test_catalog(self):
        items = list(bundles())
        names = [i[0] for i in items]
        self.assertGreaterEqual(len(names), 60)
        self.assertEqual(len(names), len(set(names)))
        self.assertIn("litellm-routing", names)
        self.assertIn("openclaw-tri-harness-deepseek-ollama-routing", names)

    def test_archive(self):
        self.assertEqual(archive({"SKILL.md": b"a"}), archive({"SKILL.md": b"a"}))
        for path in ["../x", "/x", "sub/.env", "foo.pem", "a\\b"]:
            with self.assertRaises(ValueError):
                validate(path)
