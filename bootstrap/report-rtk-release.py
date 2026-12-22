"""Compare the declared RTK OSS releases with GitHub without installing anything."""

import json
import re
import runpy
import subprocess
import sys
from pathlib import Path


def unique_fields(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("Duplicate GitHub field")
        result[key] = value
    return result


def github(endpoint):
    data = subprocess.check_output(
        ["gh", "api", f"repos/rtk-ai/rtk/{endpoint}", "--hostname", "github.com"],
        timeout=30,
        stderr=subprocess.DEVNULL,
    )
    result = json.loads(data.decode("utf-8"), object_pairs_hook=unique_fields)
    if not isinstance(result, dict):
        raise ValueError("Invalid GitHub response")
    return result


def source_matches(tag, revision):
    ref = github(f"git/ref/tags/{tag}")
    if ref.get("ref") != f"refs/tags/{tag}":
        return False
    target = ref.get("object")
    seen = set()
    while isinstance(target, dict):
        sha = target.get("sha")
        if not isinstance(sha, str) or not re.fullmatch(r"[0-9a-f]{40}", sha):
            return False
        if target.get("type") == "commit":
            return sha == revision
        if target.get("type") != "tag" or sha in seen or len(seen) >= 4:
            return False
        seen.add(sha)
        annotation = github(f"git/tags/{sha}")
        if annotation.get("sha") != sha:
            return False
        target = annotation.get("object")
    return False


def fetch(endpoint):
    release = github(f"releases/{endpoint}")
    if (
        release.get("draft") is not False
        or release.get("prerelease") is not False
        or not isinstance(release.get("tag_name"), str)
        or not re.fullmatch(r"v[0-9]+\.[0-9]+\.[0-9]+", release["tag_name"])
    ):
        raise ValueError("Invalid stable release metadata")
    return release


def verify(tag, release, artifacts):
    assets = release.get("assets")
    if release["tag_name"] != tag or not isinstance(assets, list) or not all(isinstance(a, dict) for a in assets):
        raise ValueError("Invalid declared release metadata")
    failures = []
    for target, digest in artifacts.values():
        name = f"rtk-oss-{target}.tar.gz"
        matches = [a for a in assets if a.get("name") == name]
        if (
            len(matches) != 1
            or matches[0].get("state") != "uploaded"
            or type(matches[0].get("size")) is not int
            or matches[0]["size"] <= 0
            or matches[0].get("digest") != f"sha256:{digest}"
        ):
            failures.append(target)
    if failures:
        print(f"- {tag} missing, incomplete, duplicate or changed archive metadata for {', '.join(failures)}")
        return False
    print(f"- {tag} matches all {len(artifacts)} declared archive digests")
    return True


def main():
    manifest = runpy.run_path(str(Path(__file__).with_name("install-rtk.py")))
    active = "v" + manifest["VERSION"]
    version, revision, candidate = manifest["CANDIDATE"]
    staged = "v" + version
    print("### RTK OSS release review\n")
    print(f"Installer default {active} · staged candidate {staged}")
    latest = fetch("latest")
    upstream = latest["tag_name"]
    print(f"Upstream stable {upstream}\n")
    if upstream not in (active, staged):
        print("Compatibility review required before changing either declaration.\n")
    ok = True
    for tag, commit, artifacts in (
        (active, manifest["SOURCE_REVISION"], manifest["ARTIFACTS"]),
        (staged, revision, candidate),
    ):
        try:
            release = latest if upstream == tag else fetch(f"tags/{tag}")
            if not verify(tag, release, artifacts):
                ok = False
            if not source_matches(tag, commit):
                print(f"- {tag} Git reference does not resolve to the declared source")
                ok = False
            else:
                print(f"- {tag} Git reference matches {commit}")
        except (OSError, ValueError, RecursionError, subprocess.SubprocessError):
            print(f"- {tag} verification incomplete. Check GitHub CLI access and metadata.")
            ok = False
    return 0 if ok else 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError, RecursionError, subprocess.SubprocessError):
        print("RTK release verification incomplete. Check GitHub CLI access and release metadata.")
        sys.exit(1)
