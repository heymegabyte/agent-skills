"""Check private store scope and the write/fallback boundary."""

import importlib.util
from io import BytesIO, TextIOWrapper
from pathlib import Path
import tempfile
import unittest
from unittest.mock import AsyncMock, patch


spec = importlib.util.spec_from_file_location(
    "cognee_memory", Path(__file__).resolve().parents[2] / "bin" / "cognee-memory.py",
)
memory = importlib.util.module_from_spec(spec)
spec.loader.exec_module(memory)


class CogneeMemoryTests(unittest.TestCase):
    def test_new_store_is_private_and_subdirectories_cannot_redirect_storage(self):
        with tempfile.TemporaryDirectory() as temp:
            store = Path(temp) / "store"
            self.assertEqual(memory.private_store(store, True), store.resolve())
            self.assertEqual(store.stat().st_mode & 0o777, 0o700)
            (store / "data").symlink_to(temp, target_is_directory=True)
            with self.assertRaisesRegex(ValueError, "symbolic"):
                memory.private_store(store, False)

    def test_failed_write_does_not_delegate_a_possible_second_write(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(
            memory.sys, "argv", ["cognee-memory.py", "remember", "--store", temp, "--dataset", "fixture"],
        ), patch.object(memory.sys, "stdin", TextIOWrapper(BytesIO(b"synthetic decision"))), patch.object(
            memory, "configure",
        ), patch.object(memory, "operate", AsyncMock(side_effect=RuntimeError("write failure"))), patch.object(
            memory, "fallback",
        ) as fallback, patch.object(memory.sys, "stderr"):
            self.assertEqual(memory.main(), 1)
            fallback.assert_not_called()
