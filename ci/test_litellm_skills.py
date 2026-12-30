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


class DeliveryTest(unittest.TestCase):
    def test_air_gapped_packages(self):
        from litellm_skills import archive, destinations, PRIVATE_ONLY
        import io
        import posixpath
        import zipfile

        items = list(bundles())
        self.assertEqual(len(items), 60)
        self.assertEqual(sum(name not in PRIVATE_ONLY.values() for name, _ in items), 58)
        for name, files in items:
            with zipfile.ZipFile(io.BytesIO(archive(files))) as z:
                self.assertEqual([p for p in z.namelist() if p.split("/")[-1] == "SKILL.md"], ["SKILL.md"])
                for path in z.namelist():
                    if not path.endswith(".md"):
                        continue

                    def check(link):
                        destination = posixpath.normpath(posixpath.join(posixpath.dirname(path), link))
                        self.assertIn(destination, files, name + " " + destination)
                        self.assertTrue(z.read(destination))
                        return link

                    destinations(z.read(path).decode(), check)

    def test_catalog_boundary(self):
        from litellm_skills import catalog, PRIVATE_ONLY

        base = [str(i) for i in range(58)]
        files = {k + "/SKILL.md" for k in base + list(PRIVATE_ONLY)}
        self.assertEqual(len(catalog(files, base)), 60)
        for dirty in [files | {"unaudited/SKILL.md"}, files - {"1/SKILL.md"}]:
            with self.assertRaises(ValueError):
                catalog(dirty, base)

    def test_readback_guard(self):
        from unittest.mock import patch
        from litellm_skills import inventory, manifest, reconcile

        sample = manifest([("demo", {"SKILL.md": b"body"})])
        title, = sample["entries"]
        row = {"id": "old", "display_title": title}
        for page in [{"has_more": True}, {"data": [row, row]}]:
            with patch("litellm_skills.api", return_value=page), self.assertRaises(RuntimeError):
                inventory()
        with patch("litellm_skills.api", return_value={**row, "instructions": "changed"}):
            with self.assertRaises(RuntimeError):
                reconcile(sample, {title: "old"})
        with patch("litellm_skills.api", return_value=row) as call:
            self.assertEqual(reconcile(sample, {title: "old"})["instructions_verified"], 0)
            call.assert_called_once_with("/old")

    def test_delivery_vs_approval(self):
        import tempfile
        from pathlib import Path
        from litellm_skills import fingerprint, manifest, verify_receipt

        data = {"SKILL.md": b"body", "references/doc.md": b"page"}
        sample = manifest([("demo", data)])
        sha, sig = "a" * 40, fingerprint(sample)
        title, = sample["entries"]
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            buf = root / (title.split("/")[1] + ".zip")
            buf.write_bytes(archive(data))
            self.assertEqual(verify_receipt(sample, sha, sha, sig, root), 1)
            for stale in [(sha, "b" * 40, sig), (sha, sha, "c" * 64)]:
                with self.assertRaises(RuntimeError):
                    verify_receipt(sample, *stale, root)
            buf.write_bytes(archive({**data, "references/doc.md": b"wrong page"}))
            with self.assertRaises(RuntimeError):
                verify_receipt(sample, sha, sha, sig, root)
