"""Synthetic Claude stream and local launcher controls. Never contact a provider."""

import json
import os
import runpy
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
EVAL = runpy.run_path(str(ROOT / "evals/rtk-claude-paired.py"))
COMMAND = EVAL["COMMAND"]
MARKER = "0123456789abcdef"
RAW = "marker=" + MARKER + "x" * 500


def events():
    return [
        {"type": "system", "subtype": "init", "model": "claude-sonnet-5"},
        {
            "type": "assistant",
            "message": {
                "content": [
                    {"type": "tool_use", "id": "call", "name": "Bash", "input": {"command": COMMAND}},
                ]
            },
        },
        {
            "type": "user",
            "message": {
                "content": [
                    {"type": "tool_result", "tool_use_id": "call", "is_error": False, "content": RAW},
                ]
            },
        },
        {"type": "result", "subtype": "success", "result": MARKER, "is_error": False},
    ]


def stream(rows, session="private-session"):
    return b"\n".join(json.dumps({"session_id": session, **row}).encode() for row in rows)


def grade(rows):
    return EVAL["parse_turn"](stream(rows), COMMAND, MARKER, 0, 1.25)[0]


class Paired(unittest.TestCase):
    def test_evaluator_budget(self):
        import yaml

        config = yaml.safe_load((ROOT / "evals/rtk-claude.promptfoo.yaml").read_text())
        options = config["evaluateOptions"]
        self.assertGreater(options["timeoutMs"], 1000 * (15 + 10 + 4 * 75 + 2 * 10))
        self.assertIs(options["cache"], False)
        self.assertEqual(options["maxConcurrency"], 1)
        self.assertEqual(config["prompts"], [EVAL["CASE"]])

    def test_valid_and_missing_usage(self):
        receipt = grade(events())
        self.assertTrue(receipt["task_passed"])
        self.assertTrue(all(value is None for value in receipt["usage"].values()))
        for text in (MARKER, "private-session", RAW):
            self.assertNotIn(text, json.dumps(receipt))

    def test_answer_and_parity_are_independent(self):
        rows = events()
        rows[-1]["result"] = "answer " + MARKER
        receipt = grade(rows)
        self.assertFalse(receipt["task_passed"])
        self.assertEqual(receipt["answer_state"], "extra-text")
        self.assertEqual(receipt["tool_bytes"], len(RAW))

    def test_invalid_order_and_identity(self):
        for change in (
            lambda r: r.insert(1, r.pop(2)),
            lambda r: r.insert(1, r.pop()),
            lambda r: r.insert(1, {**r[1], "session_id": "other"}),
            lambda r: r[0].update(model=None),
            lambda r: r[1]["message"]["content"][0].update(id=None),
            lambda r: r[1].update(type="user"),
            lambda r: r[2].update(type="assistant"),
            lambda r: r[1]["message"].update(model="claude-opus-4"),
            lambda r: r[1]["message"]["content"][0]["input"].update(run_in_background=True),
        ):
            rows = events()
            change(rows)
            with self.subTest(change=change):
                try:
                    result = grade(rows)
                except ValueError:
                    continue
                self.assertFalse(result["task_passed"])

    def test_auxiliary_session_and_parent_identity(self):
        for field in ("progress", "system", "assistant", "user"):
            rows = events()
            if field in ("progress", "system"):
                rows.insert(2, {"type": field, "session_id": "private-other"})
            else:
                rows[1 if field == "assistant" else 2]["parent_tool_use_id"] = "private-parent"
            with self.subTest(field=field):
                with self.assertRaises(ValueError) as failure:
                    grade(rows)
                self.assertNotIn("private-", str(failure.exception))

    def test_top_level_messages_and_sessionless_metadata(self):
        rows = events()
        for row in rows[1:3]:
            row["parent_tool_use_id"] = None
        data = b'{"type":"metadata"}\n' + stream(rows)
        self.assertTrue(EVAL["parse_turn"](data, COMMAND, MARKER, 0, 1)[0]["task_passed"])

    def test_duplicate_keys(self):
        data = stream(events()).replace(b'"type": "result"', b'"type":"user","type":"result"')
        with self.assertRaises(ValueError):
            EVAL["parse_turn"](data, COMMAND, MARKER, 0, 1)

    def test_ambiguous_artifact(self):
        rows = events()
        ref = "Raw output artifact: " + "a" * 32
        rows[2]["message"]["content"][0]["content"] = f"{MARKER}\n{ref}\n{ref}"
        with patch(
            "subprocess.run",
            side_effect=[
                subprocess.CompletedProcess([], 0, stream(rows)),
                subprocess.CompletedProcess([], 0, RAW.encode()),
            ],
        ) as run:
            receipt = EVAL["run_turn"](ROOT, ROOT, MARKER, RAW.encode(), True, ROOT / "rtk")
        self.assertFalse(receipt["exact_output_parity"])
        self.assertEqual(run.call_count, 1)

    def synthetic_pair(self, *, replay=False, mutate=False, corruption=None):
        calls = []
        originals = []

        def baseline(args, **kwargs):
            self.assertEqual(args, COMMAND.split())
            self.assertNotIn("RIPGREP_CONFIG_PATH", kwargs["env"])
            fixture = (kwargs["cwd"] / "index.txt").read_bytes()
            data = b"".join(
                b"index.txt:%d:" % number + line for number, line in enumerate(fixture.splitlines(keepends=True), 1)
            )
            if corruption == "fixture":
                (kwargs["cwd"] / "index.txt").write_bytes(b"changed during search")
            elif corruption:
                data = corruption(data)
            originals.append(data)
            return data

        def launch(args, **kwargs):
            if args[1].endswith("rtk-recover.py"):
                return subprocess.CompletedProcess(args, 0, originals[0].removesuffix(b"\n"))
            self.assertIsNone(corruption, "invalid baseline reached the provider launcher")
            self.assertTrue(args[1].endswith("rtk-claude-launch.py"))
            env = kwargs["env"]
            self.assertNotIn("RIPGREP_CONFIG_PATH", env)
            self.assertEqual(env["EMDASH_RTK_LIVE_EVAL"], "1")
            mode = env.get("RTK_DISABLED") != "1"
            calls.append((mode, env["EMDASH_RTK_STORE"]))
            rows = events()
            content = MARKER + "\nRaw output artifact: " + "a" * 32 if mode else originals[0].decode()
            rows[2]["message"]["content"][0]["content"] = content
            if mutate:
                (kwargs["cwd"] / "index.txt").write_text("modified")
            data = stream(rows, "session-" + str(1 if replay else len(calls)))
            return subprocess.CompletedProcess(args, 0, data)

        with (
            patch.dict(os.environ, RIPGREP_CONFIG_PATH="ignored", RTK_DISABLED="1"),
            patch.dict(EVAL["evaluate"].__globals__, verify_rtk=lambda: (ROOT / "rtk", {})),
            patch("secrets.token_hex", return_value=MARKER),
            patch("subprocess.check_output", side_effect=baseline),
            patch("subprocess.run", side_effect=launch),
        ):
            report = EVAL["evaluate"]()
        self.assertEqual([m for m, _ in calls], [True, False, False, True])
        self.assertEqual(len({store for _, store in calls}), 4)
        self.assertTrue(report["passed"])
        self.assertNotIn(MARKER, json.dumps(report))

    def test_pair(self):
        self.synthetic_pair()

    def test_corrupt_baseline_stops_before_launch(self):
        for corrupt in (
            "fixture",
            lambda data: data.replace(b"row-0249", b"row-0248"),
            lambda data: data.replace(b"index.txt:9:", b"index.txt:8:"),
            lambda data: data.replace(b"index.txt:", b"other.txt:"),
            lambda data: data.removesuffix(b"\n"),
        ):
            with self.subTest(corrupt=corrupt), self.assertRaisesRegex(ValueError, "baseline"):
                self.synthetic_pair(corruption=corrupt)

    def test_replay(self):
        with self.assertRaisesRegex(ValueError, "session"):
            self.synthetic_pair(replay=True)

    def test_fixture_drift(self):
        with self.assertRaisesRegex(ValueError, "fixture"):
            self.synthetic_pair(mutate=True)

    def test_launcher_uses_subscription_wrapper(self):
        with tempfile.TemporaryDirectory() as folder:
            binary = Path(folder) / "claude"
            binary.write_text(
                '#!/bin/sh\ntest -z "$ANTHROPIC_API_KEY$OPENAI_API_KEY$ANTHROPIC_AUTH_TOKEN$CODEX_API_KEY"\n'
            )
            binary.chmod(0o700)
            env = dict(
                os.environ,
                PATH=folder + os.pathsep + os.defpath,
                RTK_DISABLED="1",
                EMDASH_RTK_LIVE_EVAL="1",
                ANTHROPIC_API_KEY="fake",
                OPENAI_API_KEY="fake",
                ANTHROPIC_AUTH_TOKEN="fake",
                CODEX_API_KEY="fake",
            )
            result = subprocess.run(
                [sys.executable, "-B", ROOT / "control-plane/rtk-claude-launch.py"],
                env=env,
                capture_output=True,
                timeout=5,
            )
            self.assertEqual(result.returncode, 0)


if __name__ == "__main__":
    unittest.main()
