"""Run the offline tests, or print one synthetic JSON input with --example CHECK."""
import json
import sys
import unittest

import audit
from check_reset import compare


def billing():
    rows = [dict(id=f"charge-{i}", task="one", stage=stage, provider="pool-a", currency="USD",
                 billing="metered", micros=i+1, incurred="2027-02-01T04:00:00Z",
                 posted="2027-02-01T08:00:00Z") for i, stage in
            enumerate(("classifier", "solver", "retry", "fallback", "tool"))]
    return dict(day="2027-01-31", zone="America/New_York", settled=True, completed=["one"],
                charges=rows, totals=[dict(provider="pool-a", currency="USD", micros=15)])


def traces():
    return dict(task="job-a", orca=True, verified_result=True, events=[
        dict(service=service, id=f"event-{n}", task="job-a", link="client" if service=="portal" else "direct")
        for n, service in enumerate(("paperclip", "orca", "proxy", "portal", "outcome"))
    ])


def turns(cap=3, approved="non-thinking-test"):
    """Replay a synthetic tool-result continuation without any external side effect."""
    thinking_model = "thinking-test"
    history = []
    attempts = []

    def request(model):
        if len(attempts) >= cap:
            return
        thinking = model == thinking_model
        turn = 2 if history else 1
        effects = 0
        if not history:
            effects = 1
            # The test adapter intentionally omits the prior provider's reasoning field.
            history.extend([{"role": "assistant", "tool_call": "example"},
                            {"role": "tool", "result": "synthetic"}])
            status = "tool_result"
        elif thinking and "reasoning_content" not in history[0]:
            status = "reasoning_content_rejected"
        else:
            status = "completed"
        attempts.append(dict(turn=turn, model=model, status=status, thinking=thinking,
                             tool_effects=effects, new_wakes=0))
        return status

    request(thinking_model)
    if request(thinking_model) == "reasoning_content_rejected" and approved == "non-thinking-test":
        request(approved)
    return dict(group="paperclip/auto", approved_fallback=approved, cap=cap, attempts=attempts)


def stores():
    baseline = dict(result="completed", provider_calls=1, fallback_calls=0, micros=7, ms=10)
    return dict(supported=True, enabled=True, all_stores_down=True, protected=True,
                baseline=baseline, unrelated=baseline.copy(), recovered=dict(baseline, ms=12),
                unavailable=dict(result="budget_store_unavailable", provider_calls=0,
                                 fallback_calls=0, micros=0, ms=5))


def models():
    base = dict(accepted=True, model="routine", classifier_timeout=False, classifier_micros=0, other_micros=10)
    return dict(blinded=True, currency="USD", max_micros_per_accept=18, tasks=[
        dict(id="a", kind="fix", explicit="routine", baseline=base.copy(), candidate=base.copy()),
        dict(id="b", kind="review", explicit=None, baseline=base.copy(), candidate=dict(base, classifier_micros=1)),
        dict(id="c", kind="incident", explicit=None, baseline=dict(base, accepted=False),
             candidate=dict(base, classifier_micros=2, model="premium", other_micros=25)),
    ])


def search():
    return dict(supported=True, visibility_verified=True, embeddings_approved=True, held_out=True,
                max_ms=35, max_micros=7, tasks=[
        dict(id="one", kind="exact", allowed=["a"], target="a", baseline=["a"], candidate=["a"], ms=4, micros=0),
        dict(id="two", kind="paraphrase", allowed=["a","b"], target="b", baseline=["a"],
             candidate=["a","b"], ms=35, micros=5),
        dict(id="three", kind="restricted", allowed=["a"], target="c", baseline=[],
             candidate=[], ms=15, micros=2),
    ])


EXAMPLES = dict(settle=billing, trace=traces, recovery=turns, outage=stores, routing=models, retrieval=search)


class Tests(unittest.TestCase):
    def test_examples(self):
        self.assertEqual(set(EXAMPLES), set(audit.CHECKS))
        for name, example in EXAMPLES.items():
            with self.subTest(check=name):
                self.assertTrue(audit.CHECKS[name](example())["passed"])
                with self.assertRaises(ValueError):
                    audit.CHECKS[name]({**example(), "unexpected": "private"})

    def test_ledger(self):
        result = audit.settle(billing())
        self.assertEqual(result["completed_tasks"], 1)
        item = result["accounts"][0]
        self.assertEqual(item["metered_micros_per_completion"], 15)
        self.assertEqual(item["posted_later"], 5)
        self.assertEqual(item["stages"]["retry"], 3)

    def test_currency_and_allowance(self):
        d = billing()
        d["charges"].append(dict(d["charges"][0], provider="pool-b", currency="EUR", billing="subscription",
                                 micros=None))
        d["totals"].append(dict(provider="pool-b", currency="EUR", micros=0))
        r = audit.settle(d)
        self.assertTrue(r["passed"])
        self.assertEqual(r["accounts"][1]["subscription_events"], 1)
        d["charges"][-1]["billing"] = "unknown"
        self.assertFalse(audit.settle(d)["passed"])
        self.assertIsNone(audit.settle(d)["accounts"][1]["metered_micros_per_completion"])

    def test_reconciliation_holds(self):
        for key, value in (("micros", 2), ("posted", None)):
            d = billing()
            d["charges"][0][key] = value
            self.assertFalse(audit.settle(d)["passed"])
        self.assertFalse(audit.settle(dict(billing(), settled=False))["passed"])
        with self.assertRaises(ValueError):
            audit.settle(dict(billing(), zone="UTC"))

    def test_duplicate_events(self):
        d = billing()
        d["charges"].append(d["charges"][0])
        with self.assertRaises(ValueError):
            audit.settle(d)
        with self.assertRaises(ValueError):
            audit.settle(dict(billing(), completed=["one","one"]))

    def test_exact_trace(self):
        d = traces()
        d["events"][3].update(task=None, link="timing")
        result = audit.trace(d)
        self.assertFalse(result["passed"])
        self.assertEqual(result["missing"], ["portal"])
        d["events"][0]["task"] = "other"
        with self.assertRaises(ValueError):
            audit.trace(d)

    def test_serial_trace(self):
        d = traces()
        d["orca"] = False
        del d["events"][1]
        self.assertTrue(audit.trace(d)["passed"])
        self.assertFalse(audit.trace(dict(d, verified_result=False))["passed"])

    def test_rejection_and_bounded_recovery(self):
        self.assertEqual(len(turns(cap=2)["attempts"]), 2)
        self.assertEqual(len(turns(approved="other")["attempts"]), 2)
        self.assertFalse(audit.recovery(turns(approved="other"))["passed"])
        d = turns()
        self.assertFalse(audit.recovery(dict(d, attempts=d["attempts"][:2]))["passed"])
        self.assertFalse(audit.recovery(dict(d, cap=2))["passed"])
        self.assertFalse(audit.recovery(dict(d, group="another/auto"))["passed"])
        for k, v in (("tool_effects",1), ("new_wakes",1), ("model","unapproved"), ("thinking",True)):
            d = turns()
            d["attempts"][2][k] = v
            self.assertFalse(audit.recovery(d)["passed"])

    def test_outage_control(self):
        for key in ("fallback_calls", "micros", "provider_calls"):
            d = stores()
            d["unavailable"][key] = 1
            self.assertFalse(audit.outage(d)["passed"])
        for key in ("baseline", "recovered", "unrelated"):
            d = stores()
            d[key]["result"] = "failed"
            self.assertFalse(audit.outage(d)["passed"])
        self.assertFalse(audit.outage(dict(stores(), supported=False))["passed"])

    def test_paired_evaluation(self):
        d = models()
        self.assertEqual(audit.routing(d)["arms"]["candidate"]["micros_per_accept"], 16)
        self.assertFalse(audit.routing(dict(d, max_micros_per_accept=15))["passed"])
        self.assertFalse(audit.routing(dict(d, blinded=False))["passed"])
        d["tasks"][0]["candidate"]["model"] = "different"
        self.assertFalse(audit.routing(d)["passed"])
        d = models()
        d["tasks"][1]["candidate"]["accepted"] = False
        self.assertFalse(audit.routing(d)["passed"])

    def test_private_search(self):
        for k,v in (("embeddings_approved",False),("max_ms",34),("max_micros",6),("held_out",False)):
            self.assertFalse(audit.retrieval({**search(),k:v})["passed"])
        for i, answer in ((0,[]), (1,["a"]), (2,["c"])):
            d = search()
            d["tasks"][i]["candidate"] = answer
            self.assertFalse(audit.retrieval(d)["passed"])

    def test_fixed_and_calendar(self):
        self.assertEqual(compare(["2027-01-31T00:00Z","2027-03-02T00:00Z","2027-04-01T00:00Z"]), 2)
        local = ["2027-02-01T05:00Z","2027-03-01T05:00Z","2027-04-01T04:00Z"]
        self.assertEqual(compare(local, "calendar", "America/New_York"), 2)
        with self.assertRaises(ValueError):
            compare(local, "fixed")
        with self.assertRaises(ValueError):
            compare(local, "calendar", "UTC")
        with self.assertRaises(ValueError):
            compare(["2027-02-01","2027-03-01","2027-04-01"], "calendar")
        with self.assertRaises(ValueError):
            compare(local[:2])


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--example":
        print(json.dumps(EXAMPLES[sys.argv[2]](), indent=2))
    else:
        unittest.main()
