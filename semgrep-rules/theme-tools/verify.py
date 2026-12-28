"""Check the local Semgrep kit against its annotated examples."""

import json
import re
import subprocess
import sys
from pathlib import Path


def unique_object(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("duplicate JSON key")
    return result


def inventory():
    folder = Path("fixtures")
    configs = sorted(p for p in Path(".").iterdir() if p.suffix in (".yaml", ".yml"))
    if not configs or folder.is_symlink():
        raise ValueError("expected local configs and fixtures")
    remaining = set(folder.iterdir())
    seen = set()
    for config in configs:
        if not re.fullmatch(r"[A-Za-z0-9_][\w.-]*", config.stem):
            raise ValueError(f"invalid config name {config}")
        matches = [p for p in remaining if p.stem == config.stem and p.suffix]
        if len(matches) != 1:
            raise ValueError(f"expected one fixture for {config}")
        fixture = matches[0]
        remaining.remove(fixture)
        if any(p.is_symlink() or not p.is_file() for p in (fixture, config)):
            raise ValueError(f"expected regular files for {config}")
        ids = re.findall(r"^ +- id: ([\w.-]+) *$", config.read_text(encoding="utf-8"), re.M)
        if not ids or len(set(ids)) != len(ids) or seen.intersection(ids):
            raise ValueError(f"missing or duplicate rule IDs in {config}")
        seen.update(ids)
        positives = {name: [] for name in ids}
        negatives = set()
        lines = fixture.read_text(encoding="utf-8").splitlines()
        for i, line in enumerate(lines):
            marker = re.fullmatch(r"(?:#|//)\s*(ruleid|ok):\s*([\w.-]+)", line.strip())
            if not marker:
                continue
            kind, name = marker.groups()
            if (
                name not in positives
                or i + 1 >= len(lines)
                or not lines[i + 1].strip()
                or lines[i + 1].lstrip().startswith(("#", "//"))
            ):
                raise ValueError(f"invalid annotation at {fixture}:{i + 1}")
            if kind == "ok":
                negatives.add(name)
            else:
                positives[name].append(i + 2)
        if negatives != set(ids) or not all(positives.values()):
            raise ValueError(f"missing annotations in {fixture}")
        yield config, fixture, positives
    if remaining:
        raise ValueError(f"unpaired fixtures {sorted(remaining)}")


def verify(config, fixture, positives):
    result = subprocess.run(
        ["semgrep", "scan", "--metrics=off", "--test", "--json", "--config", str(config), str(fixture)],
        stdout=subprocess.PIPE,
        check=True,
        timeout=90,
    )
    report = json.loads(result.stdout, object_pairs_hook=unique_object)
    if report["config_missing_tests"] != [] or report["config_with_errors"] != []:
        raise ValueError("missing tests or configuration errors")
    results = report["results"]
    if not isinstance(results, dict) or results.keys() != {config.name}:
        raise ValueError("unexpected config results")
    checks = results[config.name]["checks"]
    if not isinstance(checks, dict) or checks.keys() != positives.keys():
        raise ValueError("incomplete rule results")
    target = str(fixture.resolve())
    for name, expected in positives.items():
        check = checks[name]
        if check["passed"] is not True or check["errors"] != []:
            raise ValueError(f"{name} failed")
        matches = check["matches"]
        if not isinstance(matches, dict) or matches.keys() != {target}:
            raise ValueError(f"wrong fixture for {name}")
        for key in ("expected_lines", "reported_lines"):
            values = matches[target][key]
            if not isinstance(values, list) or not all(type(v) is int for v in values) or sorted(values) != expected:
                raise ValueError(f"{name} {key} must match {expected}")


def main():
    try:
        subprocess.run(["semgrep", "--version"], check=True, timeout=30)
        pairs = list(inventory())
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        print(error, file=sys.stderr)
        return 1
    failed = False
    for config, fixture, positives in pairs:
        print(f"== {config.stem} ==", flush=True)
        try:
            verify(config, fixture, positives)
        except (OSError, ValueError, TypeError, KeyError, subprocess.SubprocessError) as error:
            print(f"FAIL {config}: {error}", file=sys.stderr)
            failed = True
        else:
            print(f"{len(positives)}/{len(positives)} checks passed")
    return int(failed)


if __name__ == "__main__":
    sys.exit(main())
