"""Synthetic pairs for the offline portal benchmark. No live calls."""

import csv
import io
import unittest

from benchmark import COLUMNS, MODES, compare


def samples(count=1, client="fixture"):
    return [dict(client=client, pair=f"p{i}", catalog=catalog, task="read-label", scope="policy-v1",
                 operation="read", approved="true", portal_policy="default_on", mode=mode,
                 expected_policy="allow", policy="allow", correct="true", result="match-a",
                 input_tokens=101 if mode == "default_on" else 95, round_trips=2, latency_ms=i + 1)
            for catalog in ("small", "large") for i in range(count) for mode in MODES]


def run(rows):
    data = io.StringIO()
    writer = csv.DictWriter(data, fieldnames=COLUMNS)
    writer.writeheader()
    writer.writerows(rows)
    data.seek(0)
    return compare(data)


class Benchmark(unittest.TestCase):
    def test_paired_nearest_rank_and_totals(self):
        result = run(reversed(samples(20)))[0]
        self.assertEqual(result["decision"], "review_exception")
        for catalog in result["catalogs"].values():
            self.assertEqual(catalog["pairs"], 20)
            self.assertEqual(catalog["off"]["p95_ms"], 19)
            self.assertEqual(catalog["off"]["correct"], 20)
            self.assertEqual(catalog["off"]["policy_matches"], 20)
            self.assertEqual(catalog["off"]["round_trips"], 40)
            self.assertEqual(catalog["off_minus_default"]["input_tokens"], -120)
            self.assertFalse(catalog["p95_is_max"])

    def test_no_improvement_and_mixed_results(self):
        rows = samples()
        for row in rows:
            row["input_tokens"] = 100
        self.assertEqual(run(rows)[0]["decision"], "retain_default")
        for key in ["round_trips", "input_tokens", "latency_ms"]:
            rows = samples()
            rows[-1][key] = 5000
            self.assertEqual(run(rows)[0]["decision"], "retain_default")

    def test_client_isolation_and_bad_outcomes(self):
        for change in [dict(correct="false"), dict(policy="deny"), dict(result="wrong"),
                       dict(scope="new-identity"), dict(expected_policy="deny")]:
            rows = samples(client="a") + samples(client="b")
            rows[1].update(change)
            results = run(rows)
            self.assertEqual([r["decision"] for r in results], ["blocked", "review_exception"])
            self.assertEqual(results[0]["catalogs"]["small"]["mismatched_pairs"], 1)

    def test_equal_denials_alone_cannot_promote(self):
        rows = samples()
        for row in rows:
            row.update(expected_policy="deny", policy="deny", result="denied")
        self.assertEqual(run(rows)[0]["decision"], "blocked")

    def test_reject_unpaired_or_invalid_metrics(self):
        rows = samples()
        for malformed in ([], rows[:-1], rows[:2], rows + rows[:1]):
            with self.assertRaises(ValueError):
                run(malformed)
        for change in [dict(task="other"), dict(latency_ms="nan"), dict(input_tokens=-1),
                       dict(approved="false"), dict(operation="write"), dict(portal_policy="enforced")]:
            rows = samples()
            rows[0].update(change)
            with self.assertRaises(ValueError):
                run(rows)


if __name__ == "__main__":
    unittest.main()
