#!/usr/bin/env python3
"""Upload a Worker version without promoting it. Version URLs can use production resources.

The upload result (ok) and validated link availability (reviewReady) are separate.
The helper does not request the public URL or verify runtime behavior.
"""

import argparse
import json
import re
import subprocess
import sys

LABEL = r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?"
VERSION_URL = re.compile(rf"https://(?P<worker>{LABEL})\.(?P<account>{LABEL})\.workers\.dev/?")
ANSI_COLOR = re.compile(r"\x1b\[[0-9;]*m")


def parse_stdout(text):
    """Collect unambiguous fields without consuming the following line."""
    fields = {}
    for line in ANSI_COLOR.sub("", text or "").splitlines():
        key, _, value = line.strip().partition(":")
        fields.setdefault(key, set()).add(value.strip())

    def single(key):
        values = fields.get(key, set())
        if len(values) == 1:
            value = next(iter(values))
            if re.fullmatch(r"\S+", value):
                return value
        return None

    return {
        "versionId": single("Worker Version ID"),
        "previewUrl": single("Version Preview URL"),
        "aliasUrl": single("Version Preview Alias URL"),
    }


def upload_preview(worker_dir, alias=None, wrangler="wrangler"):
    """Only offer URLs matching this successful upload and requested alias."""
    report = {
        "worker_dir": str(worker_dir),
        "ok": False,
        "reviewReady": False,
        "versionId": None,
        "previewUrl": None,
        "aliasUrl": None,
        "reviewUrl": None,
        "stderrTail": [],
    }
    cmd = ["npx", "--no-install", wrangler, "versions", "upload"]
    if alias is not None:
        if not re.fullmatch(r"[a-z][a-z0-9-]{0,60}", alias):
            return {**report, "error": "Invalid preview alias"}
        cmd += ["--preview-alias", alias]
    try:
        result = subprocess.run(cmd, cwd=worker_dir, capture_output=True, text=True, timeout=300)
    except (OSError, subprocess.SubprocessError, ValueError) as error:
        return {**report, "error": type(error).__name__}
    report["exitCode"] = result.returncode
    if result.returncode:
        return {**report, "error": "Wrangler upload failed"}
    parsed = parse_stdout((result.stdout or "") + "\n" + (result.stderr or ""))
    version = parsed["versionId"]
    if not version or not re.fullmatch(r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}", version):
        return {**report, "error": "Missing or invalid Worker version ID"}
    report.update(ok=True, versionId=version)
    url = parsed["previewUrl"]
    match = VERSION_URL.fullmatch(url or "")
    prefix = version[:8] + "-"
    if not match or not match["worker"].startswith(prefix):
        return report
    worker = match["worker"][len(prefix) :]
    if not re.fullmatch(LABEL, worker):
        return report
    report.update(previewUrl=url, reviewUrl=url, reviewReady=True)
    if alias:
        expected = f"https://{alias}-{worker}.{match['account']}.workers.dev"
        if len(alias + "-" + worker) <= 63 and parsed["aliasUrl"] in (expected, expected + "/"):
            report.update(aliasUrl=parsed["aliasUrl"], reviewUrl=parsed["aliasUrl"])
    return report


def main():
    parser = argparse.ArgumentParser(description="Worker version-preview URL for pre-promote review (idea #4).")
    parser.add_argument("--dir", required=True, help="worker directory containing wrangler.jsonc")
    parser.add_argument("--alias", help="stable preview alias (e.g. the run id or branch name)")
    args = parser.parse_args()
    report = upload_preview(args.dir, args.alias)
    print(json.dumps(report, indent=2))
    return 0 if report.get("ok") else 1


if __name__ == "__main__":
    sys.exit(main())
