#!/usr/bin/env python3
"""Plan Linux organization runners offline. Use --apply only on the designated host."""

import argparse
import json
import os
import re
import stat
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from fleet import AI, HOME, command, gh, manifest
from runner_archive import architecture, download, installation, positive, private_directory, scripts, stage
from runner_safety import audit

ORG = "heymegabyte"
GROUP = "persistent-agent-fleet"
GROUPS = f"orgs/{ORG}/actions/runner-groups"


def plan():
    config = manifest()
    machine = os.environ.get("FLEET_MACHINE_ID")
    if not machine:
        identity = HOME / ".config/agent-fleet/machine.json"
        machine = json.loads(identity.read_text())["machineId"] if identity.exists() else config["machine"]
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.-]{0,59}", machine):
        raise ValueError("Invalid machine ID")
    labels = (
        os.environ["FLEET_RUNNER_LABELS"].split(",") if "FLEET_RUNNER_LABELS" in os.environ else config["runnerLabels"]
    )
    if not isinstance(labels, list) or not all(
        re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_.-]{0,62}", label) for label in labels
    ):
        raise ValueError("Invalid runner labels")
    omit = {"linux", "self-hosted", "x64", "arm64"}
    if machine != "ubuntu-proxmox-primary":
        omit.update(("ubuntu", "proxmox-vm"))
    labels = list(dict.fromkeys(label for label in labels if label.lower() not in omit))
    count = positive(config["runnerInstances"])
    if not labels or count > 99:
        raise ValueError("Invalid runner capacity or labels")
    if any(type(row.get("enabled")) is not bool for row in config["projects"]):
        raise ValueError("Each project requires a boolean enabled flag")
    projects = [row["repository"] for row in config["projects"] if row.get("enabled") is True]
    if (
        not projects
        or len({name.lower() for name in projects}) != len(projects)
        or not all(re.fullmatch(r"heymegabyte/[a-zA-Z0-9_-][a-zA-Z0-9_.-]*", name) for name in projects)
    ):
        raise ValueError("Expected distinct enabled organization repositories")
    return {"machine": machine, "instances": count, "labels": labels, "repositories": projects, "runnerGroup": GROUP}


def pages(endpoint, field):
    rows = []
    seen = set()
    total = None
    for page in range(1, 1001):
        response = gh(f"{endpoint}?per_page=100&page={page}")
        count = response["total_count"]
        items = response[field]
        if type(count) is not int or count < 0 or (total is not None and total != count) or not isinstance(items, list):
            raise ValueError("Inconsistent GitHub inventory")
        total = count
        for item in items:
            identifier = positive(item["id"])
            if identifier in seen:
                raise ValueError("Duplicate GitHub inventory entry")
            seen.add(identifier)
            rows.append(item)
        if len(rows) == total:
            return rows
        if len(rows) > total or not items:
            break
    raise ValueError("Incomplete GitHub inventory")


def access(repositories, existing):
    ids = set()
    public = False
    for name in repositories:
        row = gh("repos/" + name)
        if row["full_name"].lower() != name.lower() or row["archived"] is not False or row["disabled"] is not False:
            raise ValueError("Repository identity or eligibility changed")
        if row["visibility"] not in ("public", "private", "internal"):
            raise ValueError("Unknown repository visibility")
        public |= row["visibility"] == "public"
        ids.add(positive(row["id"]))
    if len(ids) != len(repositories):
        raise ValueError("Repository aliases are ambiguous")
    matches = [row for row in pages(GROUPS, "runner_groups") if row["name"].lower() == GROUP]
    if len(matches) > 1:
        raise ValueError("Ambiguous runner group")
    if existing:
        if not matches or any(pool != matches[0]["id"] for pool, _ in existing.values()):
            raise ValueError("Wrong worker group")
        members = {row["id"]: row["name"] for row in pages(f"{GROUPS}/{matches[0]['id']}/runners", "runners")}
        if any(members.get(identifier) != name for identifier, (_, name) in existing.items()):
            raise ValueError("Unrecognized existing worker")
    policy = {"name": GROUP, "visibility": "selected", "allows_public_repositories": public}
    selection = {"selected_repository_ids": sorted(ids)}
    if matches:
        group = matches[0]
        if group.get("default") or group.get("inherited") or group["name"] != GROUP:
            raise ValueError("Expected the designated organization group")
        endpoint = f"{GROUPS}/{group['id']}"
        if group["visibility"] != "selected":
            raise ValueError("Review unexpected broad group visibility before registration")
        current = {row["id"] for row in pages(endpoint + "/repositories", "repositories")}
        if current != ids:
            gh(endpoint + "/repositories", "PUT", selection)
        if group["allows_public_repositories"] is not public:
            gh(endpoint, "PATCH", policy)
    else:
        group = gh(GROUPS, "POST", {**policy, **selection})
    identifier = positive(group["id"])
    endpoint = f"{GROUPS}/{identifier}"
    confirmed = gh(endpoint)
    if (
        confirmed["id"] != identifier
        or confirmed["name"] != GROUP
        or confirmed["visibility"] != "selected"
        or confirmed["allows_public_repositories"] is not public
        or {row["id"] for row in pages(endpoint + "/repositories", "repositories")} != ids
    ):
        raise ValueError("Runner group policy was not confirmed")
    return identifier


def runner_path():
    return ":".join(
        map(str, [HOME / ".local/bin", AI / "tools/bin", HOME / ".volta/bin", "/usr/local/bin", "/usr/bin", "/bin"])
    )


def configure(directory, name, labels):
    token = gh(f"orgs/{ORG}/actions/runners/registration-token", "POST")["token"]
    if not isinstance(token, str) or not token or not re.fullmatch(r"[A-Za-z0-9_.-]+", token):
        raise ValueError("Invalid registration credential")
    env = {"HOME": str(HOME), "PATH": runner_path(), "ACTIONS_RUNNER_INPUT_TOKEN": token}
    try:
        result = subprocess.run(
            [
                str(directory / "config.sh"),
                "--unattended",
                "--url",
                f"https://github.com/{ORG}",
                "--name",
                name,
                "--runnergroup",
                GROUP,
                "--labels",
                ",".join(labels),
                "--work",
                "_work",
            ],
            cwd=directory,
            env=env,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=180,
        )
    except (OSError, subprocess.TimeoutExpired):
        raise RuntimeError("Registration interrupted. Check GitHub before retrying.") from None
    if result.returncode:
        raise RuntimeError("Registration unconfirmed. Check GitHub before retrying.")


def worker_identity(directory, name):
    scripts(directory)
    config = directory / ".runner"
    if not all(
        stat.S_ISREG(file.lstat().st_mode) and file.stat().st_uid == os.getuid()
        for file in (config, directory / ".credentials")
    ):
        raise ValueError("Unsafe runner metadata")
    settings = json.loads(config.read_text())
    if (
        settings["agentName"] != name
        or settings["gitHubUrl"].rstrip("/") != f"https://github.com/{ORG}"
        or settings["poolName"] != GROUP
    ):
        raise ValueError("Worker belongs to a different machine or organization")
    return positive(settings["agentId"]), positive(settings["poolId"])


def publish(path, text):
    if path.is_symlink():
        raise ValueError("Refusing a redirected unit")
    with tempfile.TemporaryDirectory(dir=path.parent) as folder:
        staged = Path(folder) / path.name
        staged.write_text(text)
        staged.replace(path)


def install_units(workers, machine):
    units = HOME / ".config/systemd/user"
    private_directory(units)
    publish(
        units / "agent-fleet.slice",
        "[Unit]\nDescription=Persistent AI fleet resource budget\n\n[Slice]\nCPUWeight=50\nCPUQuota=600%\nMemoryHigh=8G\nMemoryMax=10G\n",
    )
    if (units / "openclaw-gateway.service").exists():
        override = units / "openclaw-gateway.service.d"
        private_directory(override)
        publish(override / "fleet-resources.conf", "[Service]\nSlice=agent-fleet.slice\nCPUWeight=50\nNice=5\n")
    for number, directory, _ in workers:
        publish(
            units / f"agent-runner-{number:02d}.service",
            f"""[Unit]
Description=Persistent GitHub Actions agent worker {number:02d}
After=network-online.target

[Service]
Type=simple
WorkingDirectory={directory}
ExecStart={directory}/run.sh
Environment="PATH={runner_path()}"
Environment="AI_MACHINE_ID={machine}"
Restart=always
RestartSec=10
KillSignal=SIGINT
TimeoutStopSec=90
Slice=agent-fleet.slice
CPUWeight=75
MemoryHigh=4G
MemoryMax=6G
UMask=0077

[Install]
WantedBy=default.target
""",
        )
    command(["systemctl", "--user", "daemon-reload"])
    for number, _, _ in workers:
        unit = f"agent-runner-{number:02d}.service"
        command(["systemctl", "--user", "enable", "--now", unit])
        if command(["systemctl", "--user", "is-active", unit]) != "active":
            raise RuntimeError("Runner unit did not activate")


def verify_online(group, expected, labels):
    required = {label.lower() for label in labels}
    for attempt in range(7):
        runners = pages(f"{GROUPS}/{group}/runners", "runners")
        online = {
            row["id"]: row["name"]
            for row in runners
            if row["status"] == "online" and required.issubset({label["name"].lower() for label in row["labels"]})
        }
        if all(online.get(identifier) == name for identifier, name in expected.items()):
            return
        if attempt < 6:
            time.sleep(5)
    raise RuntimeError("GitHub has not confirmed the expected online workers and labels")


def run(apply=False):
    details = plan()
    if not apply:
        return {**details, "applied": False}
    arch = architecture()
    if not all(re.fullmatch(r"/[a-zA-Z0-9_./-]+", str(p)) and p.resolve() == p for p in (AI, HOME)):
        raise ValueError("Unsupported systemd installation path")
    with installation(AI) as root:
        return install(details, arch, root)


def install(details, arch, root):
    if not audit(AI)["ok"]:
        raise ValueError("Review runner hooks before registration")
    workers = []
    pending = []
    existing = {}
    for number in range(1, details["instances"] + 1):
        directory = root / f"worker-{number:02d}"
        name = f"{details['machine']}-{number:02d}"
        workers.append((number, directory, name))
        if directory.is_symlink():
            raise ValueError("Redirected worker")
        if directory.exists():
            private_directory(directory)
            if (directory / ".runner").exists() or (directory / ".credentials").exists():
                identifier, pool = worker_identity(directory, name)
                if identifier in existing:
                    raise ValueError("Duplicate worker identity")
                existing[identifier] = (pool, name)
                continue
        pending.append(directory)
    with tempfile.TemporaryDirectory(dir=root) as folder:
        if pending:
            for directory in pending:
                if directory.exists() and any(directory.iterdir()):
                    scripts(directory)
            release = gh("repos/actions/runner/releases/latest")
            cache, digest = download(AI, release, arch)
            details.update(runnerVersion=release["tag_name"], archiveDigest=digest)
            staged = stage(cache, digest, Path(folder), pending)
        group = access(details["repositories"], existing)
        expected = {}
        for _, directory, name in workers:
            if directory in pending:
                if directory in staged:
                    staged[directory].replace(directory)
                configure(directory, name, details["labels"])
            identifier, pool = worker_identity(directory, name)
            if pool != group:
                raise ValueError("Wrong worker group")
            if identifier in expected:
                raise ValueError("Duplicate runner identity")
            expected[identifier] = name
        if not audit(AI)["ok"]:
            raise ValueError("Review newly configured hooks before activation")
        install_units(workers, details["machine"])
        verify_online(group, expected, [*details["labels"], "linux", "self-hosted", arch])
    return {**details, "applied": True, "groupId": group, "online": len(expected)}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--apply", action="store_true")
    try:
        print(json.dumps(run(parser.parse_args().apply)))
    except Exception:
        print(
            "Runner registration unverified. Check host, group, worker state and hooks before retrying.",
            file=sys.stderr,
        )
        sys.exit(1)
