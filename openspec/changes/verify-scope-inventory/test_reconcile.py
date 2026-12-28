import unittest

import reconcile as audit


class Inventory(unittest.TestCase):
    def setUp(self):
        self.scope, self.usage = audit.inputs()

    def test_snapshot(self):
        report = audit.reconcile(self.scope, self.usage)
        self.assertEqual(report["rawPairs"], 1741)
        self.assertEqual(report["consumerPackageKeys"], 43)
        self.assertEqual(report["packagesWithSymbols"], 42)
        self.assertEqual(report["normalizedCandidatePairs"], 1725)
        self.assertEqual(report["consumerPairCounts"]["heymegabyte/inbox.vision"], 746)
        self.assertEqual(report["consumers"], 42)
        self.assertEqual(report["unparsedOccurrences"], 2)
        self.assertEqual(len(report["packageCountCorrections"]), 2)
        self.assertEqual(report["ambiguousCloneNames"], ["homebrew-tap"])

    def test_duplicate_key(self):
        with self.assertRaises(ValueError):
            audit.decode('{"repos":[],"repos":[]}')

    def test_ambiguous_join(self):
        self.usage["byConsumer"]["homebrew-tap"] = {"@theme.tools/ui": ["Button"]}
        with self.assertRaisesRegex(ValueError, "identity"):
            audit.reconcile(self.scope, self.usage)

    def test_corruption(self):
        for path in [
            ("summary", "total"),
            ("meta", "routeInventoryScan", "monorepos"),
            ("meta", "versionDrift", "@theme-tools/shared-utils", "consumers"),
            ("meta", "infraInventoryScan", "ci", "workflowsTotal"),
        ]:
            with self.subTest(path=path):
                parent = self.scope
                for key in path[:-1]:
                    parent = parent[key]
                parent[path[-1]] += 1
                with self.assertRaises(ValueError):
                    audit.reconcile(self.scope, self.usage)
                parent[path[-1]] -= 1

    def test_duplicate_symbol(self):
        symbols = next(values for row in self.usage["byConsumer"].values() for values in row.values() if values)
        symbols.append(symbols[0])
        with self.assertRaises(ValueError):
            audit.reconcile(self.scope, self.usage)


if __name__ == "__main__":
    unittest.main()
