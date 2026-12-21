"""Check RTX helper bounds, deterministic ranking, and classifier output validation."""

import importlib.util
import subprocess
import unittest
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location(
    "rtx_helper",
    Path(__file__).resolve().parents[2] / "bin" / "rtx-helper.py",
)
helper = importlib.util.module_from_spec(spec)
spec.loader.exec_module(helper)


class RtxHelperTests(unittest.TestCase):
    def test_frontier_work_returns_to_caller_before_any_rtx_activity(self):
        with (
            patch.object(
                helper.sys,
                "argv",
                ["rtx-helper.py", "classify", "--work-class", "frontier-required"],
            ),
            patch.object(helper, "print", create=True) as output,
            patch.object(
                helper.subprocess,
                "run",
            ) as run,
            patch.object(helper.sys, "stdin", None),
        ):
            self.assertEqual(helper.main(), 76)
            output.assert_called_once_with('{"route": "frontier-required"}')
            run.assert_not_called()

    def test_embedding_ranking_breaks_ties_in_input_order(self):
        results = helper.ranking([[1, 0], [1, 0], [0, 1], [2, 0]])
        self.assertEqual([item["index"] for item in results], [0, 2, 1])
        self.assertEqual([item["score"] for item in results], [1, 1, 0])

    def test_preparation_rejects_oversized_input_and_duplicate_labels(self):
        with self.assertRaises(ValueError):
            helper.prepare("embed", {"text": "x" * 2001})
        with self.assertRaises(ValueError):
            helper.prepare("classify", {"text": "fixture", "labels": ["same", "same"]})

    def test_request_checks_admission_before_sending_private_input(self):
        with patch.object(
            helper.subprocess,
            "run",
            return_value=subprocess.CompletedProcess([], 0, b"{}"),
        ) as run:
            helper.request("fixture", "chat", {"text": "synthetic private payload"})
        arguments = run.call_args.args[0]
        command = arguments[-1]
        self.assertLess(command.index("flock"), command.index("nvidia-smi"))
        self.assertLess(command.index("-ge 7168"), command.index("http://"))
        self.assertNotIn("synthetic private payload", command)
        self.assertIn(b"synthetic private payload", run.call_args.kwargs["input"])

    def test_classifier_rejects_labels_outside_the_given_enum(self):
        data = {"text": "fixture", "labels": ["first", "second"]}
        reply = {
            "model": helper.HELPER_MODEL,
            "done": True,
            "done_reason": "stop",
            "message": {"role": "assistant", "content": '{"label":"third"}'},
        }
        with patch.object(helper, "request", return_value=reply):
            with self.assertRaisesRegex(ValueError, "invalid classification label"):
                helper.classify("fixture", data)

    def test_classifier_requires_the_requested_model_and_a_finished_assistant_reply(self):
        data = {"text": "fixture", "labels": ["first", "second"]}
        message = {"role": "assistant", "content": '{"label":"first"}'}
        reply = {"model": helper.HELPER_MODEL, "done": True, "done_reason": "stop", "message": message}
        with patch.object(helper, "request", return_value=reply):
            self.assertEqual(helper.classify("fixture", data), {"label": "first"})
        for override in [
            {"model": "other"},
            {"done": False},
            {"done_reason": "length"},
            {"error": "failed"},
            {"message": dict(message, role="user")},
            {"message": dict(message, content='{"label":"second","label":"first"}')},
        ]:
            with self.subTest(override=override), patch.object(helper, "request", return_value=reply | override):
                with self.assertRaises(ValueError):
                    helper.classify("fixture", data)

    def test_embedding_rejects_invalid_directions_and_truncation(self):
        valid = {"model": helper.EMBED_MODEL, "embeddings": [[1.0] * 768]}
        with patch.object(helper, "request", return_value=valid) as call:
            self.assertEqual(helper.embeddings("fixture", ["test"]), valid["embeddings"])
            self.assertIs(call.call_args.args[2]["truncate"], False)
        for number in (0, 1e308, True, float("inf")):
            with patch.object(helper, "request", return_value=dict(valid, embeddings=[[number] * 768])):
                with self.assertRaises(ValueError):
                    helper.embeddings("fixture", ["test"])

    def test_curl_configuration_cannot_override_loopback_delivery(self):
        with patch.object(helper.subprocess, "run", return_value=subprocess.CompletedProcess([], 0, b"{}")) as run:
            helper.request("fixture", "embed", {})
        self.assertIn("curl -q ", run.call_args.args[0][-1])

    def test_cli_preserves_published_fallback_and_success_routes(self):
        import json
        import sys
        import tempfile

        with tempfile.TemporaryDirectory() as home:
            ssh = Path(home) / "ssh"
            ssh.write_text("""#!/bin/sh
case "$*" in
  *v1/models*) printf '%s' '{"data":[{"id":"qwen2.5:7b-instruct"}]}' ;;
  *api/chat*) printf '%s' '{"model":"qwen2.5:7b-instruct","done":true,"done_reason":"stop","message":{"role":"assistant","content":"{\\\"label\\\":\\\"first\\\"}"}}' ;;
  *) exit 1 ;;
esac
""")
            ssh.chmod(0o700)

            def run():
                return subprocess.run(
                    [
                        sys.executable,
                        helper.__file__,
                        "classify",
                        "--work-class",
                        "throughput-safe",
                        "--host",
                        helper.HOSTS[0],
                        "--fallback",
                        "cloud_or_cpu",
                        "--workspace",
                        home,
                    ],
                    input='{"text":"fixture","labels":["first","second"]}',
                    text=True,
                    capture_output=True,
                    timeout=10,
                    env={"PATH": home, "HOME": home},
                )

            result = run()
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(json.loads(result.stdout), {"label": "first"})
            ssh.write_text("#!/bin/sh\nexit 255\n")
            failed = run()
            self.assertEqual(failed.returncode, 75, failed.stderr)
            banner, route = failed.stdout.splitlines()
            self.assertEqual(route, "cloud_or_cpu")
            self.assertEqual(json.loads((Path(home) / ".ruflo/fallbacks.jsonl").read_text())["banner"], banner)
