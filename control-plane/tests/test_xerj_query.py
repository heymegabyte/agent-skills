"""Check scope and operation boundaries for the local XERJ query entry point."""

import importlib.util
import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location(
    "xerj_query",
    Path(__file__).resolve().parents[2] / "bin" / "xerj-query.py",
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
            "lookup",
            "repo_facts",
            None,
            None,
            5,
            subject="Fixture A",
            relation="height",
            revision=2,
        )
        self.assertEqual(path, "/_facts/repo_facts/_lookup")
        self.assertEqual(payload, {"subject": "Fixture A", "relation": "height", "revision": 2})
        with self.assertRaises(ValueError):
            xerj.build_query("lookup", "repo_facts", None, None, 5, subject="A", relation="", revision=True)

    def test_exact_literals_strengthen_lexical_leg_without_filtering_vector_results(self):
        _, payload = xerj.build_query(
            "hybrid",
            "repo-docs",
            "socket recovery",
            [1, 0],
            4,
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
            xerj.subprocess,
            "run",
            return_value=subprocess.CompletedProcess([], 0, '{"model":"fixture","embedding":[1,2]}', ""),
        ) as run:
            self.assertEqual(xerj.managed_vector("fixture", Path.cwd(), "socket recovery", contract), ([1, 2], 0))
            self.assertIn('"search_query: socket recovery"', run.call_args.kwargs["input"])
        with patch.object(
            xerj.subprocess,
            "run",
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
        hit = {"_source": {"path": "docs/guide.md", "text": text, "literals": ["E_CONNRESET", "network.retry_count"]}}
        result = {"hits": {"hits": [hit, {"_source": {"text": "other"}}]}}
        self.assertEqual(xerj.local_evidence(result, hit["_source"]["literals"]), "docs/guide.md")
        xerj.limit_search_presentation(result, 1, 80, "socket recovery", hit["_source"]["literals"])
        self.assertEqual(len(result["hits"]["hits"]), 1)
        self.assertEqual(len(hit["_source"]["text"]), 80)
        self.assertIn("E_CONNRESET", hit["_source"]["text"])
        self.assertEqual(text[hit["snippet"]["start"] : hit["snippet"]["end"]], hit["_source"]["text"])
        self.assertEqual(hit["snippet"]["source_characters"], len(text))

    def test_exact_anchor_fits_the_window_and_preserves_character_offsets(self):
        token = "x" * 80
        text = "🎵 " * 60 + token + " end" * 60
        hit = {"_source": {"text": text}}
        xerj.limit_search_presentation({"hits": {"hits": [hit]}}, 1, 80, "", ["missing", token])
        self.assertEqual(hit["_source"]["text"], token)
        self.assertEqual((hit["snippet"]["start"], hit["snippet"]["end"]), (120, 200))

    def test_ordinary_query_preserves_case_insensitive_context(self):
        text = "start " * 40 + "Recovery" + " end" * 50
        hit = {"_source": {"text": text}}
        xerj.limit_search_presentation({"hits": {"hits": [hit]}}, 1, 80, "recovery", None)
        self.assertIn("Recovery", hit["_source"]["text"])

    def test_current_receipt_requires_revision_workspace_port_and_clean_scope(self):
        revision = "a" * 40
        with tempfile.TemporaryDirectory() as temp:
            workspace = Path(temp)
            receipt = workspace / "receipt.json"
            receipt.write_text(
                json.dumps(
                    {
                        "index": "fixture",
                        "revision": revision,
                        "paths": ["docs"],
                        "workspace": str(workspace.resolve()),
                        "port": 1234,
                    }
                )
            )
            self.assertIn("does not bind", xerj.check_receipt(receipt, workspace, 4321)[1])
            with patch.object(xerj.subprocess, "check_output", return_value="b" * 40):
                self.assertIn("revision changed", xerj.check_receipt(receipt, workspace, 1234)[1])
            with (
                patch.object(xerj.subprocess, "check_output", return_value=revision),
                patch.object(
                    xerj.subprocess,
                    "run",
                    return_value=subprocess.CompletedProcess([], 1),
                ),
            ):
                self.assertIn("tracked corpus", xerj.check_receipt(receipt, workspace, 1234)[1])
            with (
                patch.object(xerj.subprocess, "check_output", return_value=revision),
                patch.object(
                    xerj.subprocess,
                    "run",
                    return_value=subprocess.CompletedProcess([], 0),
                ),
            ):
                self.assertEqual(xerj.check_receipt(receipt, workspace, 1234), (json.loads(receipt.read_text()), None))

    def test_source_verification_refuses_mismatch_and_symlink_escape(self):
        with tempfile.TemporaryDirectory() as temp:
            workspace = Path(temp)
            (workspace / "docs").mkdir()
            source = workspace / "docs" / "note.md"
            source.write_text("use --reconnect")

            def git(*args):
                return subprocess.check_output(
                    ["git", "-C", str(workspace), "-c", "core.hooksPath=/dev/null", *args],
                    env={"PATH": os.environ["PATH"], "HOME": temp, "GIT_CONFIG_NOSYSTEM": "1"},
                    text=True,
                ).strip()

            git("init", "-q")
            git("add", "docs/note.md")
            git("-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-qm", "fixture")
            receipt = {"paths": ["docs"], "revision": git("rev-parse", "HEAD")}
            hit = {"_source": {"path": "docs/note.md", "text": "use --reconnect"}}
            result = {"hits": {"hits": [hit]}}
            verified = xerj.verify_source(workspace, receipt, result, "docs/note.md")
            self.assertEqual(verified["revision"], receipt["revision"])
            self.assertEqual(len(verified["sha256"]), 64)
            duplicate = {"_source": {"path": "docs/note.md", "text": "fabricated", "literals": ["fabricated"]}}
            conflicting = {"hits": {"hits": [hit, duplicate]}}
            self.assertIsNone(xerj.verify_source(workspace, receipt, conflicting, "docs/note.md"))
            untracked = workspace / "docs/other.md"
            untracked.write_text("untracked")
            row = {"_source": {"path": "docs/other.md", "text": "untracked"}}
            self.assertIsNone(xerj.verify_source(workspace, receipt, {"hits": {"hits": [row]}}, "docs/other.md"))
            source.write_text("changed")
            row = {"_source": {"path": "docs/note.md", "text": "changed"}}
            self.assertIsNone(xerj.verify_source(workspace, receipt, {"hits": {"hits": [row]}}, "docs/note.md"))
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

    def test_query_validates_hits_and_reserves_local_evidence(self):
        with patch.object(xerj, "HTTPConnection") as connection:
            response = connection.return_value.getresponse.return_value
            response.status = 200
            for reply in [
                {"hits": {}},
                {"hits": {"hits": [None]}},
                {"hits": {"hits": []}, "_shards": {"failed": 1}},
                {"hits": {"hits": []}, "timed_out": True},
                {"hits": {"hits": []}, "local_evidence": {"source_verified": True}},
            ]:
                response.read.return_value = json.dumps(reply).encode()
                self.assertIsNotNone(xerj.local_query(1234, "/docs/_search", {})[1])
            response.read.return_value = b'{"hits":{"hits":[]}}'
            self.assertEqual(xerj.local_query(1234, "/docs/_search", {}), ({"hits": {"hits": []}}, None))

    def test_rejects_padded_queries_and_invalid_vectors(self):
        for query in (" " * 501 + "x", "\ud800"):
            with self.assertRaises(ValueError):
                xerj.build_query("keyword", "docs", query, None, 3)
        with self.assertRaises(ValueError):
            xerj.build_query("vector", "docs", 1, [1], 1)
        for embedding in ("[true]", "[1e400]"):
            output = '{"model":"fixture","embedding":' + embedding + "}"
            with patch.object(xerj.subprocess, "run", return_value=subprocess.CompletedProcess([], 0, output, "")):
                with self.assertRaises(ValueError):
                    xerj.managed_vector("fixture", Path.cwd(), "query", {"model": "fixture", "dimensions": 1})

    def test_cli_checks_entire_git_source_before_clipping_and_refuses_forged_metadata(self):
        import sys
        from hashlib import sha256
        from http.server import BaseHTTPRequestHandler, HTTPServer
        from threading import Thread

        text = "--RECONNECT --reconnect-all " + "context " * 40 + "use --reconnect"
        hit = {"_source": {"path": "docs/help.md", "text": text, "literals": ["--reconnect"]}}
        reply = {"hits": {"hits": [hit]}}

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                self.rfile.read(int(self.headers["Content-Length"]))
                self.send_response(200 if self.path == "/fixture/_search" else 404)
                self.end_headers()
                self.wfile.write(json.dumps(reply).encode())

            def log_message(self, *args):
                pass

        with tempfile.TemporaryDirectory() as home, HTTPServer(("127.0.0.1", 0), Handler) as server:
            workspace = Path(home).resolve()
            env = {"PATH": os.environ["PATH"], "HOME": home, "GIT_CONFIG_NOSYSTEM": "1"}

            def git(*args):
                return subprocess.check_output(
                    ["git", "-c", "core.hooksPath=/dev/null", *args],
                    cwd=workspace,
                    env=env,
                    text=True,
                ).strip()

            git("init", "-q")
            (workspace / "docs").mkdir()
            (workspace / "docs/help.md").write_text(text)
            git("add", "docs")
            git("-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "commit", "-qm", "test")
            revision = git("rev-parse", "HEAD")
            receipt = workspace / "receipt.json"
            receipt.write_text(
                json.dumps(
                    {
                        "workspace": str(workspace),
                        "revision": revision,
                        "paths": ["docs"],
                        "index": "fixture",
                        "port": server.server_port,
                    }
                )
            )

            def query():
                return subprocess.run(
                    [
                        sys.executable,
                        xerj.__file__,
                        "keyword",
                        "--receipt",
                        str(receipt),
                        "--verify-source",
                        "--port",
                        str(server.server_port),
                        "--snippet-chars",
                        "80",
                    ],
                    input='{"query":"connection","literals":["--reconnect"]}',
                    text=True,
                    capture_output=True,
                    cwd=workspace,
                    env=env | {"GIT_DIR": "/missing"},
                    timeout=10,
                )

            thread = Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                ok = query()
                self.assertEqual(ok.returncode, 0, ok.stderr)
                result = json.loads(ok.stdout)
                displayed = result["hits"]["hits"][0]
                self.assertEqual(displayed["_source"]["text"], text[-80:])
                self.assertEqual(displayed["snippet"]["start"], len(text) - 80)
                self.assertEqual(
                    result["local_evidence"]["source_verified"],
                    {"revision": revision, "sha256": sha256(text.encode()).hexdigest()},
                )
                reply["local_evidence"] = {"source_verified": "forged"}
                failed = query()
                self.assertEqual(failed.returncode, 75, failed.stderr)
                self.assertNotIn("forged", failed.stdout)
                self.assertEqual(failed.stdout.splitlines()[-1], "rg_or_cognee")
            finally:
                server.shutdown()
                thread.join(timeout=2)
