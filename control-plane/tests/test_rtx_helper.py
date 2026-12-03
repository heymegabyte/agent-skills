"""Check RTX helper bounds, deterministic ranking, and classifier output validation."""

import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch


spec = importlib.util.spec_from_file_location(
    "rtx_helper", Path(__file__).resolve().parents[2] / "bin" / "rtx-helper.py",
)
helper = importlib.util.module_from_spec(spec)
spec.loader.exec_module(helper)


class RtxHelperTests(unittest.TestCase):
    def test_embedding_ranking_breaks_ties_in_input_order(self):
        results = helper.ranking([[1, 0], [1, 0], [0, 1], [2, 0]])
        self.assertEqual([item["index"] for item in results], [0, 2, 1])
        self.assertEqual([item["score"] for item in results], [1, 1, 0])

    def test_preparation_rejects_oversized_input_and_duplicate_labels(self):
        with self.assertRaises(ValueError):
            helper.prepare("embed", {"text": "x" * 2001})
        with self.assertRaises(ValueError):
            helper.prepare("classify", {"text": "fixture", "labels": ["same", "same"]})

    def test_classifier_rejects_labels_outside_the_given_enum(self):
        data = {"text": "fixture", "labels": ["first", "second"]}
        with patch.object(helper, "request", return_value={"message": {"content": '{"label":"third"}'}}):
            with self.assertRaises(ValueError):
                helper.classify("fixture", data)
