#!/usr/bin/env python3
"""Verify Linux runner binaries without registering workers or starting services."""

import json
import subprocess
import tempfile
import urllib.request
from pathlib import Path

from fleet import AI, atomic_json, manifest
from runner_archive import architecture, download, installation, positive, private_directory, stage, unpack

LATEST = "https://api.github.com/repos/actions/runner/releases/latest"
MAX_METADATA = 2 * 1024 * 1024


def prepare(root):
    arch = architecture()
    count = positive(manifest()["runnerInstances"])
    if count > 99:
        raise ValueError("Invalid runner capacity")
    with urllib.request.urlopen(LATEST, timeout=30) as response:
        if response.geturl() != LATEST:
            raise ValueError("Unexpected release metadata source")
        payload = response.read(MAX_METADATA + 1)
    if len(payload) > MAX_METADATA:
        raise ValueError("Oversized runner metadata")
    release = json.loads(payload)
    cache, digest = download(AI, release, arch)
    workers = [root / f"worker-{number:02d}" for number in range(1, count + 1)]
    with tempfile.TemporaryDirectory(dir=root) as folder:
        scratch = Path(folder) / "probe"
        unpack(cache, scratch, digest)
        result = subprocess.run(
            [str(scratch / "bin/Runner.Listener"), "--version"],
            cwd=scratch,
            env={"HOME": folder, "PATH": "/usr/bin:/bin"},
            check=True,
            timeout=30,
            capture_output=True,
            text=True,
        )
        if result.stdout.strip() != release["tag_name"][1:]:
            raise ValueError("Runner version mismatch")
        staged = stage(cache, digest, Path(folder), workers)
        for worker, candidate in staged.items():
            candidate.replace(worker)
    return {
        "version": release["tag_name"],
        "digest": digest,
        "instances": count,
        "status": "binaries verified; registration pending",
    }


def main():
    with installation(AI) as root:
        report = AI / "state/runner-preparation.json"
        private_directory(report.parent)
        atomic_json(report, {"status": "in progress"})
        try:
            result = prepare(root)
        except Exception:
            atomic_json(report, {"status": "failed"})
            raise
        atomic_json(report, result)


if __name__ == "__main__":
    main()
