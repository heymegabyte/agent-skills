"""Check scope and operation boundaries for the local XERJ query entry point."""

import importlib.util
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

    def test_hybrid_uses_one_index_and_two_bounded_query_legs(self):
        path, payload = xerj.build_query("hybrid", "repo-docs", "pytest", [1, 0], 4)
        self.assertEqual(path, "/repo-docs/_search")
        self.assertEqual(payload["size"], 4)
        legs = payload["query"]["hybrid"]["queries"]
        self.assertEqual(legs[0]["query"], {"match": {"text": "pytest"}})
        self.assertEqual(legs[1]["query"]["knn"]["k"], 4)
        with self.assertRaises(ValueError):
            xerj.build_query("vector", "repo-docs", None, [float("nan")], 4)
