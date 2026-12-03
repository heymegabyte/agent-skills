"""Check scope and operation boundaries for the local XERJ query entry point."""

import importlib.util
import json
import tempfile
import subprocess
from unittest.mock import patch
from pathlib import Path
import unittest


spec = importlib.util.spec_from_file_location(
    "xerj_query", Path(__file__).resolve().parents[2] / "bin" / "xerj-query.py",
)
xerj = importlib.util.module_from_spec(spec)
spec.loader.exec_module(xerj)


class XerjQueryTests(unittest.TestCase):
    def test_namespace_is_exact_and_query_paths_are_disjoint(self):
        for scope in ("*", "team-*", "a/_facts/b", "a,b"):
            with self.subTest(scope=scope), self.assertRaises(ValueError):
                xerj.build_query("keyword", scope, "fixture", None, 5)
        self.assertEqual(
            xerj.build_query("facts", "fixture", "question", None, 5),
            ("/_facts/fixture/_ask", {"question": "question"}),
        )

    def test_exact_fact_lookup_pins_relation_subject_and_optional_revision(self):
        path, payload = xerj.build_query(
            "lookup", "repo_facts", None, None, 5, subject="Fixture A", relation="height", revision=2,
        )
        self.assertEqual(path, "/_facts/repo_facts/_lookup")
        self.assertEqual(payload, {"subject": "Fixture A", "relation": "height", "revision": 2})
        with self.assertRaises(ValueError):
            xerj.build_query("lookup", "repo_facts", None, None, 5, subject="A", relation="", revision=True)

    def test_exact_literals_strengthen_lexical_leg_without_filtering_vector_results(self):
        _, payload = xerj.build_query(
            "hybrid", "repo-docs", "socket recovery", [1, 0], 4,
            literals=["E_CONNRESET", "--reconnect", "E_CONNRESET"],
        )
        lexical, vector = payload["query"]["hybrid"]["queries"]
        self.assertEqual(lexical["weight"], 2)
        self.assertEqual(vector["query"]["knn"]["k"], 4)
        terms = lexical["query"]["bool"]["should"]
        self.assertEqual(terms[1]["term"]["literals"]["value"], "--reconnect")
        self.assertEqual(terms[2]["term"]["literals"]["value"], "E_CONNRESET")
        self.assertEqual(len(terms), 3)
        with self.assertRaises(ValueError):
            xerj.build_query("vector", "repo-docs", None, [1, 0], 4, literals=["--reconnect"])

    def test_managed_vector_requires_matching_model_and_dimensions(self):
        contract = {"model": "fixture", "dimensions": 2}
        with patch.object(
            xerj.subprocess, "run",
            return_value=subprocess.CompletedProcess([], 0, '{"model":"fixture","embedding":[1,2]}', ""),
        ) as run:
            self.assertEqual(xerj.managed_vector("fixture", Path.cwd(), "socket recovery", contract), ([1, 2], 0))
            self.assertIn('"search_query: socket recovery"', run.call_args.kwargs["input"])
        with patch.object(
            xerj.subprocess, "run",
            return_value=subprocess.CompletedProcess([], 0, '{"model":"wrong","embedding":[1,2]}', ""),
        ):
            with self.assertRaisesRegex(ValueError, "does not match"):
                xerj.managed_vector("fixture", Path.cwd(), "socket recovery", contract)

    def test_local_evidence_requires_all_exact_literals_in_one_named_source(self):
        def hit(path, text, literals):
            return {"_source": {"path": path, "text": text, "literals": literals}}

        tokens = ["--reconnect", "network.retry_count"]
        rows = [
            hit("docs/wrong.md", "Use --reconnect-all and set network.retry_count.", tokens),
            hit("docs/partial.md", "Use --reconnect.", ["--reconnect"]),
            hit("docs/answer.md", "Use --reconnect and set network.retry_count.", tokens),
        ]
        self.assertIsNone(xerj.local_evidence({"hits": {"hits": rows[:2]}}, tokens))
        self.assertEqual(xerj.local_evidence({"hits": {"hits": rows}}, tokens), "docs/answer.md")

    def test_bounds_results_and_anchors_snippets_without_losing_source_location(self):
        text = "filler " * 100 + "E_CONNRESET. " + "filler " * 100 + "network.retry_count."
        hit = {"_source": {"path": "docs/guide.md", "text": text,
                           "literals": ["E_CONNRESET", "network.retry_count"]}}
        result = {"hits": {"hits": [hit, {"_source": {"text": "other"}}]}}
        self.assertEqual(xerj.local_evidence(result, hit["_source"]["literals"]), "docs/guide.md")
        xerj.limit_search_presentation(result, 1, 80, "socket recovery", hit["_source"]["literals"])
        self.assertEqual(len(result["hits"]["hits"]), 1)
        self.assertEqual(len(hit["_source"]["text"]), 80)
        self.assertIn("E_CONNRESET", hit["_source"]["text"])
        self.assertEqual(text[hit["snippet"]["start"]:hit["snippet"]["end"]], hit["_source"]["text"])
        self.assertEqual(hit["snippet"]["source_characters"], len(text))

    def test_current_receipt_requires_revision_workspace_port_and_clean_scope(self):
        revision = "a" * 40
        with tempfile.TemporaryDirectory() as temp:
            workspace = Path(temp)
            receipt = workspace / "receipt.json"
            receipt.write_text(json.dumps({
                "index": "fixture", "revision": revision, "paths": ["docs"],
                "workspace": str(workspace.resolve()), "port": 1234,
            }))
            self.assertIn("does not bind", xerj.check_receipt(receipt, workspace, 4321)[1])
            with patch.object(xerj.subprocess, "check_output", return_value="b" * 40):
                self.assertIn("revision changed", xerj.check_receipt(receipt, workspace, 1234)[1])
            with patch.object(xerj.subprocess, "check_output", return_value=revision), patch.object(
                xerj.subprocess, "run", return_value=subprocess.CompletedProcess([], 1),
            ):
                self.assertIn("tracked corpus", xerj.check_receipt(receipt, workspace, 1234)[1])
            with patch.object(xerj.subprocess, "check_output", return_value=revision), patch.object(
                xerj.subprocess, "run", return_value=subprocess.CompletedProcess([], 0),
            ):
                self.assertEqual(xerj.check_receipt(receipt, workspace, 1234), (json.loads(receipt.read_text()), None))

    def test_source_verification_refuses_mismatch_and_symlink_escape(self):
        with tempfile.TemporaryDirectory() as temp:
            workspace = Path(temp)
            (workspace / "docs").mkdir()
            source = workspace / "docs" / "note.md"
            source.write_text("use --reconnect")
            receipt = {"paths": ["docs"], "revision": "a" * 40}
            hit = {"_source": {"path": "docs/note.md", "text": "use --reconnect"}}
            result = {"hits": {"hits": [hit]}}
            verified = xerj.verify_source(workspace, receipt, result, "docs/note.md")
            self.assertEqual(verified["revision"], receipt["revision"])
            self.assertEqual(len(verified["sha256"]), 64)
            source.write_text("use --reconnect-always")
            self.assertIsNone(xerj.verify_source(workspace, receipt, result, "docs/note.md"))
            source.unlink()
            outside = workspace / "outside.md"
            outside.write_text("use --reconnect")
            source.symlink_to(outside)
            self.assertIsNone(xerj.verify_source(workspace, receipt, result, "docs/note.md"))

    def test_hybrid_uses_one_index_and_two_bounded_query_legs(self):
        path, payload = xerj.build_query("hybrid", "repo-docs", "pytest", [1, 0], 4)
        self.assertEqual(path, "/repo-docs/_search")
        self.assertEqual(payload["size"], 4)
        legs = payload["query"]["hybrid"]["queries"]
        self.assertEqual(legs[0]["query"], {"match": {"text": "pytest"}})
        self.assertEqual(legs[1]["query"]["knn"]["k"], 4)
        with self.assertRaises(ValueError):
            xerj.build_query("vector", "repo-docs", None, [float("nan")], 4)
