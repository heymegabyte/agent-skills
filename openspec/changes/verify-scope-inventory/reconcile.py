"""Check the two historical JSON snapshots without loading consumer projects."""

import json
import re
from collections import Counter, defaultdict
from pathlib import Path


def require(condition, field):
    if not condition:
        raise ValueError(field)


def decode(text):
    def unique(pairs):
        result = dict(pairs)
        require(len(result) == len(pairs), "duplicate JSON key")
        return result

    def invalid(value):
        raise ValueError(value)

    return json.loads(text, object_pairs_hook=unique, parse_constant=invalid)


def inputs():
    base = Path(__file__).resolve().parents[1] / "adopt-engineering-standards-kit"
    return tuple(
        decode((base / name).read_text(encoding="utf8"))
        for name in ("scope-inventory.json", "theme-tools-usage-catalog.json")
    )


def check(record, **expected):
    for key, value in expected.items():
        require(json.dumps(record[key], sort_keys=True) == json.dumps(value, sort_keys=True), key)


def distinct(values, field):
    require(
        isinstance(values, list)
        and all(isinstance(x, str) and x.strip() for x in values)
        and len(values) == len(set(values)),
        field,
    )
    return values


def check_observations(row, *, flags=(), counts=()):
    for field in flags:
        require(type(row.get(field)) is bool, field)
    for field in counts:
        require(type(row.get(field)) is int and row[field] >= 0, field)


def inventory(scope):
    rows, meta = scope["repos"], scope["meta"]
    for row in rows:
        check_observations(row, flags=("localClone", "isDomainNamed"))
    local = [r for r in rows if r["localClone"]]
    distinct([r["full_name"].casefold() for r in rows], "duplicate identity")
    check(
        scope["summary"],
        total=len(rows),
        byOrg=Counter(r["org"] for r in rows),
        domainNamed=sum(r["isDomainNamed"] for r in rows),
        locallyCloned=len(local),
    )
    require(set(distinct(meta["orgs"], "organization list")) == set(scope["summary"]["byOrg"]), "organization list")
    ranges = defaultdict(Counter)
    consumers = Counter()
    routes = []
    for row in rows:
        check(row, full_name=row["org"] + "/" + row["name"])
        require(row["infra"].get("cloned", True) is row["localClone"], "clone status")
        adoption = row["adoption"]
        require(row["localClone"] is (adoption is not None), "clone coverage")
        if adoption is None:
            require("routeInventory" not in row and "themeToolsUsage" not in row, "unknown adoption")
            continue
        check_observations(adoption, flags=("jsonRender",))
        infra = row["infra"]
        check_observations(
            infra, flags=("lefthook", "husky"), counts=("ciWorkflowCount", "ciWorkflowsPushPr", "customGitHooks")
        )
        require(infra["ciWorkflowsPushPr"] <= infra["ciWorkflowCount"], "ciWorkflowsPushPr")
        versions = adoption["themeToolsVersions"]
        require(set(distinct(adoption["themeToolsPackages"], "packages")) == set(versions), "versions")
        check(adoption, consumesThemeTools=bool(versions))
        require(("routeInventory" in row) == bool(versions), "route coverage")
        if versions:
            routes.append(row["routeInventory"])
        for package, spec in versions.items():
            values = distinct(spec if isinstance(spec, list) else [spec], "range")
            require(values, "empty ranges")
            ranges[package].update(values)
            consumers[package] += 1
    stacks = Counter(s for r in local for s in distinct(r["adoption"]["stack"], "stack"))
    check(
        meta["adoptionScan"],
        scanned=len(local),
        consumesThemeTools=len(routes),
        usesJsonRender=sum(r["adoption"]["jsonRender"] for r in local),
        angularPresent=stacks["angular"],
        stackCounts=stacks,
    )
    drift = sorted(p for p, counts in ranges.items() if len(counts) > 1)
    check(
        meta["versionScan"],
        reposWithVersions=len(routes),
        packagesTracked=len(ranges),
        packagesWithDrift=len(drift),
        driftedPackages=drift,
    )
    require(set(meta["versionDrift"]) == set(ranges), "package coverage")
    for package, counts in ranges.items():
        check(
            meta["versionDrift"][package], consumers=consumers[package], distinctRanges=len(counts), distribution=counts
        )
    fields = ("routeElements", "honoRouteDecls", "registryEntries", "componentFiles")
    for route in routes:
        check_observations(
            route,
            flags=("isMonorepo", "routeTreeGen"),
            counts=(*fields, "routeFiles", "layoutFiles", "appTsxBytes", "sourceRoots"),
        )
    check(
        meta["routeInventoryScan"],
        consumersScanned=len(routes),
        accountedFor=len(routes),
        monorepos=sum(r["isMonorepo"] for r in routes),
        routingKinds=Counter(r["routingKind"] for r in routes),
        routeTotals={k: sum(r[k] for r in routes) for k in fields},
    )
    infra = [r["infra"] for r in local]
    summary = meta["infraInventoryScan"]
    check(summary, reposTotal=len(rows), cloned=len(local), notCloned=len(rows) - len(local))
    check(
        summary["instructions"],
        withAny=sum(bool(r["instructions"]) for r in infra),
        breakdown=Counter(i for r in infra for i in distinct(r["instructions"], "instructions")),
    )
    check(summary["hooks"], **{k: sum(r[k] for r in infra) for k in ("lefthook", "husky")})
    check(summary["mcpScopes"], repoDotMcpJson=sum(".mcp.json" in r["mcpConfigFiles"] for r in infra))
    check(
        summary["ci"],
        reposWithWorkflows=sum(r["ciWorkflowCount"] > 0 for r in infra),
        workflowsTotal=sum(r["ciWorkflowCount"] for r in infra),
        reposReferencingPushPrTriggers=sum(r["ciWorkflowsPushPr"] > 0 for r in infra),
    )
    return rows


def reconcile(scope, usage):
    rows = inventory(scope)
    by_name = defaultdict(list)
    for row in rows:
        by_name[row["name"].casefold()].append(row)
    raw, normalized, fixes, rejected = set(), set(), [], []
    estate = {(k, name) for k, values in usage["estateCatalog"].items() for name in distinct(values, "estate symbols")}
    observed = set()
    package_keys = set()
    corrected = {}
    for metadata in (scope["meta"]["componentUsageScan"], usage["meta"], usage["meta"]["componentUsageScan"]):
        check(metadata, estatePackagesUsed=len(usage["estateCatalog"]), estateDistinctSymbols=len(estate))
    check(
        usage["meta"],
        consumersScanned=scope["meta"]["routeInventoryScan"]["consumersScanned"],
        monorepos=scope["meta"]["routeInventoryScan"]["monorepos"],
    )
    for name, packages in usage["byConsumer"].items():
        matches = by_name[name.casefold()]
        require(len(matches) == 1 and matches[0]["name"] == name, "ambiguous or unknown identity")
        row = matches[0]
        observed.add(row["full_name"])
        recorded = row["themeToolsUsage"]
        counts = recorded["byPackage"]
        check_observations(counts, counts=counts)
        check(recorded, packages=len(counts), distinctSymbols=sum(counts.values()))
        require(set(packages) == set(counts), "usage package coverage")
        package_keys.update(packages)
        corrected[row["full_name"]] = sum(len(v) for v in packages.values())
        for package, values in packages.items():
            if len(values) != counts[package]:
                fixes.append([row["full_name"], package, counts[package], len(values)])
            for value in distinct(values, "consumer symbols"):
                raw.add((package, value))
                match = re.fullmatch(r"(?:type )?([$A-Za-z_][$A-Za-z0-9_]*)", value)
                if match:
                    normalized.add((package, match[1]))
                else:
                    rejected.append([row["full_name"], package])
    require(
        observed == {r["full_name"] for r in rows if r.get("themeToolsUsage", {}).get("packages")}, "consumer coverage"
    )
    check(usage["meta"]["componentUsageScan"], consumersImportingAtSource=len(observed))
    return {
        "consumerPairCounts": corrected,
        "consumerPackageKeys": len(package_keys),
        "emptyOnlyPackages": sorted(package_keys - {k for k, _ in raw}),
        "consumers": len(observed),
        "declaredConsumers": usage["meta"]["consumersImportingAtSource"],
        "scopeDeclaredConsumers": scope["meta"]["componentUsageScan"]["consumersImportingAtSource"],
        "rawPairs": len(raw),
        "packagesWithSymbols": len({k for k, _ in raw}),
        "estatePairs": len(estate),
        "onlyInConsumerUnion": len(raw - estate),
        "onlyInEstate": len(estate - raw),
        "normalizedCandidatePairs": len(normalized),
        "packageCountCorrections": sorted(fixes),
        "unparsedOccurrences": len(rejected),
        "unparsedLocations": sorted(rejected),
        "ambiguousCloneNames": sorted(k for k, v in by_name.items() if sum(r["localClone"] for r in v) > 1),
    }


if __name__ == "__main__":
    print(json.dumps(reconcile(*inputs()), indent=2, sort_keys=True))
