import unittest
from route import plan

class Routes(unittest.TestCase):
    def pick(self, **updates):
        facts = dict(kind="app",state="new",orca="absent",routes={"primary":"ready"},
                     account_confirmed=True, independent=True, parallel=True, budget_confirmed=True)
        return plan({**facts, **updates})

    def test_hosts(self):
        for extra, result in [({}, "serial"), (dict(native_workers=True), "native"),
                              (dict(orca="verified"), "orca"), (dict(worker=True), "assigned-worker")]:
            self.assertEqual(self.pick(**extra)["execution"],result)
        for extra in [dict(orca_only=True), dict(orca="running"), dict(orca="unknown"),
                      dict(independent=False), dict(budget_confirmed=False)]:
            self.assertEqual(self.pick(**extra)["decision"],"hold")

    def test_no_replay(self):
        for state in ("uncertain","completed","pending","denied"):
            self.assertIsNone(self.pick(state=state, native_workers=True)["route"])

    def test_owner_and_write(self):
        self.assertIsNone(self.pick(paperclip_owned=True)["route"])
        self.assertIsNone(self.pick(account_confirmed=False)["route"])
        self.assertIsNone(self.pick(write=True)["route"])
        self.assertEqual(self.pick(write=True,effect_approved=True,orca="verified")["execution"],"serial")

    def test_preference(self):
        both = {"primary":"ready","native":"ready"}
        self.assertEqual(self.pick(routes=both)["route"],"primary")
        self.assertEqual(self.pick(routes=both,native_advantage=True)["route"],"native")
        for status in ("denied","unknown"):
            self.assertIsNone(self.pick(routes={"primary":status,"native":"ready"})["route"])

    def test_composio(self):
        facts = dict(routes={"primary":"missing","native":"missing","composio":"ready"},
                     operator=True,consent=True,inner_grant=True)
        self.assertEqual(self.pick(**facts)["route"],"composio")
        self.assertEqual(self.pick(**facts,orca="verified")["execution"],"serial")
        for flag in ("consent","operator","inner_grant"):
            self.assertIsNone(self.pick(**{**facts,flag:False})["route"])
        self.assertIsNone(self.pick(**facts,worker=True)["route"])

    def test_dedicated(self):
        for kind in ("paperclip","local","cloudflare-api","model"):
            self.assertIsNone(self.pick(kind=kind)["route"])
            self.assertEqual(self.pick(kind=kind,routes={kind:"ready"},owner_confirmed=True)["route"],kind)
        self.assertIsNone(self.pick(kind="model",routes={"model":"ready"},budget_confirmed=False)["route"])

    def test_strict(self):
        for facts in [dict(worker="false"),dict(secret="bogus"),dict(routes={"primary":"typo"})]:
            with self.assertRaises(ValueError): self.pick(**facts)
