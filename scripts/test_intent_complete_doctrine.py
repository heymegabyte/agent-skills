import importlib.util
from pathlib import Path
import tempfile
import unittest


ROOT = Path(__file__).resolve().parent.parent
SPEC = importlib.util.spec_from_file_location(
    "intent_doctrine", ROOT / "scripts/check-intent-complete-doctrine.py"
)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader
SPEC.loader.exec_module(MODULE)


class IntentCompleteDoctrineTest(unittest.TestCase):
    def test_repository_contract(self):
        self.assertEqual([], MODULE.validate(ROOT))

    def test_missing_same_turn_contract_fails(self):
        with tempfile.TemporaryDirectory() as tmp:
            test_root = Path(tmp)
            for relative in MODULE.REQUIRED:
                target = test_root / relative
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text("\n".join(MODULE.REQUIRED[relative]))
            pack = test_root / "_packs/core.yml"
            pack.parent.mkdir(parents=True)
            pack.write_text(
                "members:\n  - rules/intent-complete-delivery\n  - rules/context-hydration\n"
                "  - rules/production-delivery-closure\n"
            )
            codex = test_root / ".codex-plugin/plugin.json"
            codex.parent.mkdir(parents=True)
            codex.write_text('{"files":["rules/production-delivery-closure.md"]}')
            opencode = test_root / ".opencode/config.json"
            opencode.parent.mkdir(parents=True)
            opencode.write_text('{"instructions":["rules/production-delivery-closure.md"]}')
            contract = test_root / "rules/openspec-operating-contract.md"
            contract.write_text("Same-turn phase continuity is mandatory when possible")
            failures = MODULE.validate(test_root)
            self.assertTrue(any("apply the change" in failure for failure in failures))

    def test_missing_production_delivery_member_fails(self):
        with tempfile.TemporaryDirectory() as tmp:
            test_root = Path(tmp)
            for relative in MODULE.REQUIRED:
                target = test_root / relative
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text("\n".join(MODULE.REQUIRED[relative]))
            pack = test_root / "_packs/core.yml"
            pack.parent.mkdir(parents=True)
            pack.write_text(
                "members:\n  - rules/intent-complete-delivery\n  - rules/context-hydration\n"
            )
            codex = test_root / ".codex-plugin/plugin.json"
            codex.parent.mkdir(parents=True)
            codex.write_text('{"files":["rules/production-delivery-closure.md"]}')
            opencode = test_root / ".opencode/config.json"
            opencode.parent.mkdir(parents=True)
            opencode.write_text('{"instructions":["rules/production-delivery-closure.md"]}')
            failures = MODULE.validate(test_root)
            self.assertIn(
                "_packs/core.yml: missing rules/production-delivery-closure",
                failures,
            )


if __name__ == "__main__":
    unittest.main()
