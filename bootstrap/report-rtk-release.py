"""Compare the declared RTK OSS releases with GitHub without installing anything."""

import json
import re
import runpy
import subprocess
import sys
from pathlib import Path


def fetch(endpoint):
    data = subprocess.check_output(
        ["gh", "api", f"repos/rtk-ai/rtk/releases/{endpoint}"], timeout=30, stderr=subprocess.DEVNULL
    )
    release = json.loads(data)
    if (
        not isinstance(release, dict)
        or release.get("draft") is not False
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
        if [a.get("digest") for a in assets if a.get("name") == name] != [f"sha256:{digest}"]:
            failures.append(target)
    if failures:
        print(f"- {tag} missing, duplicate or changed archive metadata for {', '.join(failures)}")
        return False
    print(f"- {tag} matches all {len(artifacts)} declared archive digests")
    return True


def main():
    manifest = runpy.run_path(str(Path(__file__).with_name("install-rtk.py")))
    active = "v" + manifest["VERSION"]
    version, _, candidate = manifest["CANDIDATE"]
    staged = "v" + version
    print("### RTK OSS release review\n")
    print(f"Installer default {active} · staged candidate {staged}")
    latest = fetch("latest")
    upstream = latest["tag_name"]
    print(f"Upstream stable {upstream}\n")
    if upstream not in (active, staged):
        print("Compatibility review required before changing either declaration.\n")
    ok = True
    for tag, artifacts in ((active, manifest["ARTIFACTS"]), (staged, candidate)):
        release = latest if upstream == tag else fetch(f"tags/{tag}")
        if not verify(tag, release, artifacts):
            ok = False
    return 0 if ok else 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError, subprocess.SubprocessError):
        print("RTK release verification incomplete. Check GitHub CLI access and release metadata.")
        sys.exit(1)
