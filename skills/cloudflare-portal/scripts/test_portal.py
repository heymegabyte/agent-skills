import unittest
from copy import deepcopy
from portal_plan import effective, plan, verify


class Portal(unittest.TestCase):
    def setUp(self):
        self.snapshot = {"version": "r1", "body": {"name": "Demo", "description": "Fixture",
                         "hostname": "portal.example.org", "code_mode": "default_on", "secure_web_gateway": True,
                         "servers": [{"server_id": "a", "on_behalf": True, "default_disabled": False,
                                      "updated_tools": [{"name": "post", "enabled": False}]}]},
                         "inventory": [{"id": "a", "status": "ready", "auth": "connected", "shared_callback": False,
                                        "tools": ["list", "post"], "prompts": ["summary"]}]}

    def test_copy_and_future(self):
        before = self.snapshot
        new = plan(before, before, ["a"])
        verify(before, new, {**before, "body": new})
        self.assertFalse(before["body"]["servers"][0]["default_disabled"])
        inv = deepcopy(before["inventory"][0])
        for kind, allowed in [("tools", "list"), ("prompts", "summary")]:
            inv[kind].append("new")
            self.assertEqual(effective(new["servers"][0], inv, kind), {allowed})
        verify(before, before["body"], before)

    def test_guard(self):
        old = self.snapshot
        for bad in [{**old, "version": "r2"}, {**old, "inventory": []}]:
            with self.assertRaises(ValueError):
                plan(old, bad, ["a"])
        with self.assertRaises(ValueError):
            verify(old, plan(old, old, ["a"]), old)
        with self.assertRaises(ValueError):
            plan(old, old, ["b"])
