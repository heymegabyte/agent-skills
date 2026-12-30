"""Offline contract fixtures, including pinned UTF-16 load_skill reads."""
import hashlib
import json
import subprocess
import sys
import unittest
from pathlib import Path
from uuid import UUID

from preflight import evaluate
from skill_pages import load_reference

ROOT = Path(__file__).resolve().parents[1]
ID, VERSION = (str(UUID(int=i)) for i in (1, 2))


def simulate(content, count, requests):
    encoded = content.encode()
    raw = content.encode("utf-16-le")

    def fetch(args):
        requests.append(args)
        start, pos = args["offset"], args["fileOffset"]
        end = min(start + 6000, len(raw) // 2)
        try:
            portion = raw[2 * start:2 * end].decode("utf-16-le")
        except UnicodeDecodeError:
            end -= 1
            portion = raw[2 * start:2 * end].decode("utf-16-le")
        return {"skillId": args["skill"], "versionId": args["versionId"], "path": args["path"],
                "sha256": hashlib.sha256(encoded).hexdigest() if not (start or pos) else None,
                "byteSize": len(encoded), "fileCount": count, "text": portion,
                "files": [{"path": f"files/{i}.md"} for i in range(pos, min(count, pos + 50))],
                "nextOffset": end if end * 2 < len(raw) else None,
                "nextFileOffset": pos + 50 if pos + 50 < count else None}
    return fetch


class TestPages(unittest.TestCase):
    def test_saved_sources_and_final_paragraph(self):
        for source in (ROOT / "references").glob("*.md"):
            with self.subTest(source=source.name):
                raw = source.read_bytes()
                requests = []
                path = f"references/{source.name}"
                text, files = load_reference(simulate(raw.decode(), 2, requests), ID, VERSION, path)
                self.assertEqual(hashlib.sha256(text.encode()).digest(), hashlib.sha256(raw).digest())
                self.assertEqual(text.split("\n\n")[-1], raw.decode().split("\n\n")[-1])
                self.assertEqual(len(files), 2)
                self.assertTrue(all(r["versionId"] == VERSION for r in requests))
                if len(raw) > 6100:
                    self.assertGreater(len(requests), 1)

    def test_independent_cursors_and_surrogate_boundary(self):
        requests = []
        content = "a" * 5999 + "🌏end"
        text, files = load_reference(simulate(content, 131, requests), ID, VERSION)
        self.assertEqual(text, content)
        self.assertEqual(files, [f"files/{i}.md" for i in range(131)])
        self.assertEqual([(r["offset"], r["fileOffset"]) for r in requests], [(0, 0), (5999, 50), (6004, 100)])

    def test_rejects_page_corruption_and_cursor_cycles(self):
        for updates in [{"nextOffset": 0}, {"nextFileOffset": 0}, {"versionId": ID},
                        {"nextOffset": None}, {"nextFileOffset": None}, {"sha256": "bad"},
                        {"files": [{"path": "same"}] * 50}, {"path": "other.md"}]:
            with self.subTest(updates=list(updates)), self.assertRaises(ValueError):
                base = simulate("x" * 6100, 80, [])
                load_reference(lambda args: {**base(args), **updates}, ID, VERSION)

    def test_path_must_be_relative(self):
        for path in ["../other", "/tmp/sample", ".\\sample", "x/../../anything"]:
            with self.assertRaises(ValueError):
                load_reference(simulate("x", 1, []), ID, VERSION, path)

    def test_jsonl_compare(self):
        path = "references/setup.md"
        source = ROOT / path
        requests = []
        fetch = simulate(source.read_text(encoding="utf-8"), 55, requests)
        load_reference(fetch, ID, VERSION, path)
        data = "".join(json.dumps(fetch(args)) + "\n" for args in list(requests))
        cmd = [sys.executable, "-B", str(ROOT / "scripts/skill_pages.py"), ID, VERSION, path, str(source)]
        result = subprocess.run(cmd, input=data, capture_output=True, text=True, timeout=5)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(json.loads(result.stdout)["files"], 55)
        self.assertEqual(subprocess.run(cmd, input=data + "{}", capture_output=True, text=True, timeout=5).returncode, 2)


class TestPreflight(unittest.TestCase):
    def setUp(self):
        self.rows = json.loads((ROOT / "references/preflight.json").read_text())

    def decision(self, mode, **changes):
        result, status = evaluate(mode, {**self.rows[mode], **changes})
        self.assertEqual(status, int(result.get("decision", "pass") != "pass"))
        return result.get("decision", result)

    def test_runner_after_restart(self):
        self.assertEqual(self.decision("runner"), "pass")
        row = self.rows["runner"]
        for phase in ("cold", "restart"):
            row[phase]["homeMode"] = "isolated"
        self.assertEqual(self.decision("runner", homeMode="isolated"), "pass")
        row["restart"]["skills"].remove("paperclip")
        self.assertIn("missing:paperclip", self.decision("runner", homeMode="isolated"))
        self.assertEqual(self.decision("runner", provider="acp-codex"), "unsupported_home")

    def test_assistant(self):
        self.assertEqual(self.decision("assistant"), "pass")
        self.assertEqual(self.decision("assistant", auth="agent"), "wrong_assistant_route")
        self.assertEqual(self.decision("assistant", expectedCompany="other"), "wrong_identity")
        self.assertEqual(self.decision("assistant", revokedFixtureDenied=False), "access_unverified")
        self.rows["assistant"]["connection"]["scopes"].append("paperclip:configure")
        self.assertEqual(self.decision("assistant"), "wrong_scope")

    def test_operator_handoff(self):
        self.assertEqual(self.decision("operator"), "pass")
        self.assertEqual(self.decision("operator", responsibleUser="B"), "rebind_identity")
        self.assertEqual(self.decision("operator", responsibleUser="B", sessionOwner="B", grantOwner="B",
                                       expectedAccount="account-b"), "wrong_account_or_action")
        self.assertEqual(self.decision("operator", responsibleUser="B", sessionOwner="B", grantOwner="B",
                                       expectedAccount="account-b", connectedAccount="account-b"), "pass")
        self.assertEqual(self.decision("operator", interactive=False), "no_personal_route")

    def test_policy_probe_matrix(self):
        self.assertEqual(self.decision("policy"), "pass")
        self.assertEqual(self.decision("policy", evaluatedAs="other"), "wrong_source_owner")
        self.assertEqual(self.decision("policy", materialized=False), "open_default")
        self.assertEqual(self.decision("policy", revision=5), "policy_mismatch")
        self.rows["policy"]["revokedFixture"]["allowed"] = True
        self.assertEqual(self.decision("policy"), "revocation_unverified")
        self.rows["policy"]["denied"]["skills.edit"]["allowed"] = True
        self.assertEqual(self.decision("policy"), "policy_mismatch")

    def test_antigravity(self):
        self.assertEqual(self.decision("billing", quotaAvailable=False), "wait_for_quota")
        self.assertEqual(self.decision("billing", usePaidAiCredits=True), "paid_spillover")
        self.assertEqual(self.decision("billing", paidCalls=1), "paid_spillover")
        self.assertEqual(self.decision("billing", route="litellm"), "metered_unconfirmed")
        self.assertEqual(self.decision("billing", route="litellm", meteredApproved=True, creditFresh=True,
                                       budgetReserved=True), "pass")

    def test_orca_evidence(self):
        self.assertEqual(self.decision("evidence"), "pass")
        self.assertEqual(evaluate("evidence", {"checkout": 409})[0]["decision"], "stop_checkout_conflict")
        self.assertEqual(self.decision("evidence", testedRevision="other"), "wrong_evidence")
        self.assertEqual(self.decision("evidence", results={}), "incomplete_suites")
        self.rows["evidence"]["results"]["unit"]["failed"] = 2
        self.assertEqual(self.decision("evidence"), "remediation")

    def test_replay_after_restart(self):
        events = self.rows["budget"]["events"]
        self.assertEqual(self.decision("budget", events=events[:2])["heldCents"], 60)
        after = self.decision("budget", events=json.loads(json.dumps(events + events[2:])))
        self.assertEqual(after["decisions"], ["reserve", "wait", "settled", "reserve", "duplicate", "duplicate"])
        self.assertEqual((after["spentCents"], after["heldCents"]), (15, 60))
        unknown = self.decision("budget", events=events[:2] + [dict(events[2], costCents=None), events[3]])
        self.assertEqual((unknown["unpricedRuns"], unknown["heldCents"], unknown["decisions"][-1]), (1, 60, "unpriced"))
        with self.assertRaises(ValueError):
            self.decision("budget", events=events + [dict(events[2], costCents=18)])

    def test_resume_once(self):
        events = self.rows["wakes"]["events"]
        self.assertEqual(self.decision("wakes")["waiting"], {"owner": "worker-a", "nextEvents": ["remediation_verified"]})
        base = events[0]
        clear = dict(base, id="4", kind="remediation_verified", verified=True)
        events.extend([dict(base, id="3", kind="throttled"), clear, clear,
                       dict(base, id="5", kind="capacity_ready", verified=False)])
        self.assertEqual(self.decision("wakes")["waiting"]["nextEvents"], ["capacity_ready"])
        ready = dict(base, id="6", kind="capacity_ready", verified=True)
        events.extend([ready, ready, dict(ready, id="7")])
        result = self.decision("wakes")
        self.assertEqual(result["decisions"].count("resume_once"), 1)
        self.assertIsNone(result["waiting"])

    def test_distinct_blockers(self):
        for reason, expected in [("host", "host_ready"), ("empty", "assigned"), ("approval", "approved")]:
            result = self.decision("wakes", events=[{"id": "1", "issue": "EXAMPLE-1", "kind": reason}])
            self.assertEqual(result["waiting"]["nextEvents"], [expected])

    def test_invalid_input_is_redacted(self):
        cmd = [sys.executable, "-B", str(ROOT / "scripts/preflight.py"), "billing"]
        result = subprocess.run(cmd, input='{"private-value":true}', text=True, capture_output=True, timeout=5)
        self.assertEqual(result.returncode, 2)
        self.assertNotIn("private-value", result.stdout + result.stderr)


if __name__ == "__main__":
    unittest.main()
