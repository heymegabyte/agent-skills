"""Offline regression tests. Run with python3 -B scripts/test_plan_sync.py."""

import unittest
from uuid import UUID

from plan_sync import plan


COMPANY, BASE, NEW, PIN, THIRD = [str(UUID(int=n)) for n in range(1, 6)]


class SyncTest(unittest.TestCase):
    def setUp(self):
        self.library = [
            {"id": BASE, "companyId": COMPANY, "key": "bundle/paperclip", "slug": "paperclip"},
            {"id": NEW, "companyId": COMPANY, "key": "org/ops", "slug": "ops"},
        ]
        self.snap = {"supported": True, "mode": "persistent", "warnings": [],
                     "desiredSkills": ["bundle/paperclip"],
                     "desiredSkillEntries": [{"key": "bundle/paperclip", "versionId": PIN}],
                     "entries": [{"key": "bundle/paperclip", "runtimeName": "paperclip",
                                  "state": "installed"}]}

    def test_only_missing_uuids(self):
        before = repr(self.snap)
        self.assertEqual(plan(COMPANY, self.library, self.snap, [NEW, BASE, NEW]),
                         {"mode": "add", "desiredSkills": [NEW]})
        self.assertEqual(repr(self.snap), before)

    def test_idempotent(self):
        self.snap.update(mode="ephemeral", desiredSkills=["org/ops", "bundle/paperclip"])
        self.assertIsNone(plan(COMPANY, self.library, self.snap, [NEW, BASE]))

    def test_library_boundaries(self):
        for company, selected in [(THIRD, [NEW]), (COMPANY, [THIRD]), (COMPANY, []),
                                  (COMPANY, ["ops"]), (COMPANY, [None])]:
            with self.assertRaises(ValueError):
                plan(company, self.library, self.snap, selected)

    def test_runtime_blockers(self):
        for change in [{"supported": False}, {"mode": "unsupported"}, {"warnings": ["review"]},
                       {"entries": [{"key": "other", "runtimeName": "ops"}]},
                       {"entries": [{"key": "org/ops", "state": "missing"}]},
                       {"desiredSkills": []}]:
            with self.assertRaises(ValueError):
                plan(COMPANY, self.library, {**self.snap, **change}, [NEW])

    def test_conflicting_slug(self):
        self.library.append({"id": THIRD, "companyId": COMPANY, "key": "alt/ops", "slug": "ops"})
        with self.assertRaises(ValueError):
            plan(COMPANY, self.library, self.snap, [NEW, THIRD])


if __name__ == "__main__":
    unittest.main()
