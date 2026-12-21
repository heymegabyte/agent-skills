#!/usr/bin/env python3
"""Inspect an RTK executable and an explicitly selected harness profile."""

import argparse
import hashlib
import json
import os
import platform
import re
import runpy
import shlex
import shutil
import signal
import sqlite3
import stat
import subprocess
import tarfile
import tempfile
from pathlib import Path
from urllib.parse import unquote, urlsplit

from rtk_artifacts import Artifacts, stable_read

ROOT = Path(__file__).resolve().parents[1]
PIN = runpy.run_path(str(ROOT / "bootstrap/install-rtk.py"))


def git_environment():
    # A caller may be a hook in a different checkout. Use only this local object database.
    return {
        "PATH": os.defpath,
        "LC_ALL": "C",
        "GIT_CONFIG_GLOBAL": os.devnull,
        "GIT_CONFIG_NOSYSTEM": "1",
        "GIT_NO_REPLACE_OBJECTS": "1",
        "GIT_NO_LAZY_FETCH": "1",
    }


def read_file(path, limit=1024 * 1024, *, nofollow=False):
    flags = os.O_RDONLY | os.O_NONBLOCK
    if nofollow:
        flags |= os.O_NOFOLLOW
    with os.fdopen(os.open(path, flags), "rb") as stream:
        info = os.fstat(stream.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_size > limit:
            raise ValueError("probe requires a bounded regular file")
        data = stream.read(limit + 1)
        after = os.fstat(stream.fileno())
        if (
            len(data) > limit
            or info.st_size != after.st_size
            or info.st_mtime_ns != after.st_mtime_ns
            or info.st_ctime_ns != after.st_ctime_ns
            or not os.path.samestat(info, path.stat())
        ):
            raise ValueError("probe input changed or exceeds its bound")
        return data


def selected_path(value):
    if not value.strip():
        raise argparse.ArgumentTypeError("expected a nonempty path")
    return Path(value)


def inspect_binary(binary, archive, release=None):
    version, source_revision, artifacts = release or (PIN["VERSION"], PIN["SOURCE_REVISION"], PIN["ARTIFACTS"])
    executable = shutil.which(binary)
    if not executable:
        return {"state": "degraded", "reason": "executable unavailable"}
    receipt = {"path": str(Path(executable).resolve()), "state": "degraded"}
    try:
        if archive is None:
            return receipt | {"reason": "no archive supplied for edition provenance"}
        target = artifacts.get((platform.system(), platform.machine()))
        if not target:
            return receipt | {"reason": "platform missing from artifact pins"}
        _, digest = target
        expected = PIN["verified_binary"](archive, digest)
        resolved = Path(receipt["path"])
        if not PIN["matches_payload"](resolved, expected):
            return receipt | {"reason": "binary differs from verified archive"}
        result = subprocess.run([resolved, "--version"], capture_output=True, timeout=5)
        if Path(executable).resolve(strict=True) != resolved:
            return receipt | {"reason": "executable path changed during inspection"}
        if not PIN["matches_payload"](resolved, expected):
            return receipt | {"reason": "executable changed during inspection"}
        if result.returncode or result.stdout.strip() != f"rtk {version}".encode():
            return receipt | {"reason": "unexpected executable version"}
        receipt["version"] = version
        return receipt | {
            "state": "installed",
            "edition": "rtk-oss",
            "archive_sha256": digest,
            "source_revision": source_revision,
        }
    except (OSError, ValueError, KeyError, subprocess.SubprocessError, tarfile.TarError):
        return receipt | {"reason": "version or provenance probe failed"}


def inspect_opencode_activation(config_dir):
    activation = config_dir / "plugins/emdash-rtk-profile.js"
    if not activation.exists() and not activation.is_symlink():
        return {"state": "absent"}
    try:
        declaration = read_file(activation, 4096)
        match = re.fullmatch(rb'export \{ default \} from "(file://[^"\r\n]+)";\s*', declaration)
        if len(declaration) > 4096 or not match:
            raise ValueError("unsupported activation")
        uri = urlsplit(match[1].decode("utf-8"))
        target = Path(unquote(uri.path))
        revision = target.parent.name
        bundle_root = Path.home() / ".local/share/emdash-rtk-opencode-profile"
        if (
            uri.netloc
            or uri.query
            or uri.fragment
            or target != bundle_root / revision / "rtk-opencode-profile.mjs"
            or not re.fullmatch("[0-9a-f]{40}", revision)
            or not target.is_file()
        ):
            raise ValueError("missing or unsupported bundle")
        return {"state": "configured", "declared_bundle_revision": revision}
    except (OSError, ValueError):
        return {"state": "degraded", "reason": "managed activation or bundle unavailable"}


def read_json(data):
    """Reject ambiguous JSON instead of silently keeping only the last value."""

    def unique_object(pairs):
        result = dict(pairs)
        if len(result) != len(pairs):
            raise ValueError("duplicate property")
        return result

    def invalid_constant(_):
        raise ValueError("non-JSON number")

    try:
        return json.loads(data, object_pairs_hook=unique_object, parse_constant=invalid_constant)
    except RecursionError as exc:
        raise ValueError("JSON nesting exceeds probe limit") from exc


def opencode_plugins(config):
    """Separate legacy file references from current ordered plugin directives."""
    legacy = config.get("plugin", [])
    current = config.get("plugins", [])
    if not isinstance(legacy, list) or not isinstance(current, list):
        raise ValueError("unsupported plugin declaration")
    references = []
    for entry in legacy:
        if isinstance(entry, list) and len(entry) == 2 and isinstance(entry[1], dict):
            entry = entry[0]
        if not isinstance(entry, str) or not entry:
            raise ValueError("invalid legacy plugin entry")
        references.append(entry)
    enabled = {"emdash-rtk-profile": True, "emdash-rtk-output": True}
    for entry in current:
        if isinstance(entry, dict):
            if (
                set(entry) - {"package", "options"}
                or not isinstance(entry.get("package"), str)
                or not entry["package"]
                or not isinstance(entry.get("options", {}), dict)
            ):
                raise ValueError("invalid plugin package")
            continue
        if not isinstance(entry, str) or not entry:
            raise ValueError("invalid plugin directive")
        # The managed IDs have no dotted prefix. Only exact names and * apply.
        for name in enabled:
            if entry.removeprefix("-") in ("*", name):
                enabled[name] = not entry.startswith("-")
    return references, enabled


def load_opencode_config(data, suffix):
    if suffix != ".jsonc":
        return read_json(data)
    text = data.decode("utf-8-sig")
    string = r'"(?:\\.|[^"\\])*"'
    text = re.sub(
        string + r"|//[^\r\n]*|/\*[\s\S]*?\*/", lambda token: token[0] if token[0].startswith('"') else " ", text
    )
    text = re.sub(string + r"|,\s*(?=[}\]])", lambda token: token[0] if token[0].startswith('"') else "", text)
    return read_json(text)


def inspect_opencode(config):
    activation = inspect_opencode_activation(config.parent)
    declaration = "absent"
    if config.exists() or config.is_symlink():
        try:
            data = read_file(config)
            plugins, enabled = opencode_plugins(load_opencode_config(data, config.suffix))
            adapter = (ROOT / "control-plane/rtk-opencode.mjs").as_uri()
            configured = adapter in plugins
            if (configured and not enabled["emdash-rtk-output"]) or (
                activation["state"] == "configured" and not enabled["emdash-rtk-profile"]
            ):
                raise ValueError("selected profile disables the declared plugin")
            declaration = "configured" if configured else "unconfigured"
        except (OSError, ValueError, AttributeError, TypeError):
            declaration = "degraded"

    state = "unconfigured"
    if "degraded" in (declaration, activation["state"]):
        state = "degraded"
    elif "configured" in (declaration, activation["state"]):
        state = "configured"

    store = os.environ.get("EMDASH_RTK_STORE")
    private = False
    if store and Path(store).is_absolute():
        try:
            existing = Path(store).lstat()
            private = (
                stat.S_ISDIR(existing.st_mode)
                and existing.st_uid == os.getuid()
                and not existing.st_mode & 0o077
                and os.access(store, os.W_OK | os.X_OK)
            )
        except OSError:
            pass
    return {
        "state": state,
        "json_declaration": declaration,
        "managed_activation": activation,
        "private_store_observed": private,
        "disabled_in_probe_environment": os.environ.get("RTK_DISABLED") == "1",
        "effective_configuration": "unobserved",
        "runtime_loading": "unobserved",
        "shell_interception": "unobserved",
    }


CLAUDE_BUNDLE_LAYOUTS = {
    "emdash-rtk-claude-profile": (),
    "emdash-rtk-claude-bundles": ("control-plane",),
}


def inspect_claude(settings, verified_binary):
    report = {
        "state": "unconfigured",
        "runtime_loading": "unobserved",
        "shell_interception": "unobserved",
        "disabled_in_probe_environment": os.environ.get("RTK_DISABLED") == "1",
    }
    try:
        data = read_file(settings)
        profile = read_json(data)
        if profile.get("disableAllHooks", False) is not False:
            return report | {"state": "degraded", "reason": "selected settings do not enable hooks"}
        groups = profile.get("hooks", {}).get("PostToolUse", [])
        bundle_root = Path.home() / ".local/share"
        for group in groups:
            if group.get("matcher") != "Bash":
                continue
            for hook in group.get("hooks", []):
                command = hook.get("command", "")
                if hook.get("type") != "command" or not any(name in command for name in CLAUDE_BUNDLE_LAYOUTS):
                    continue
                if hook.get("async", False) is not False or hook.get("asyncRewake", False) is not False:
                    raise ValueError("inline output replacement requires a synchronous hook")
                if "declared_bundle_revision" in report:
                    return report | {"state": "degraded", "reason": "multiple managed hooks declared"}
                args = shlex.split(command)
                if args[1:2] == ["-B"]:
                    args.pop(1)
                yield_to_gateway = args[-1:] == ["--yield-to-gateway"]
                if yield_to_gateway:
                    args.pop()
                if len(args) != 6 or args[2::2] != ["--rtk", "--store-root"]:
                    raise ValueError("unsupported hook declaration")
                python, target, binary, store = map(Path, (args[0], args[1], args[3], args[5]))
                relative = target.relative_to(bundle_root)
                layout, revision, *suffix = relative.parts
                if (
                    layout not in CLAUDE_BUNDLE_LAYOUTS
                    or not re.fullmatch("[0-9a-f]{40}", revision)
                    or tuple(suffix) != (*CLAUDE_BUNDLE_LAYOUTS[layout], "rtk-claude.py")
                    or not target.is_file()
                    or not store.is_absolute()
                    or not all(
                        path.is_absolute() and path.is_file() and os.access(path, os.X_OK) for path in (python, binary)
                    )
                ):
                    raise ValueError("missing or unsupported hook dependency")
                report["declared_bundle_revision"] = revision
                report["bundle_layout"] = layout
                if yield_to_gateway:
                    report["yields_to_gateway"] = True
                if verified_binary is None:
                    return report | {"state": "degraded", "reason": "RTK binary provenance unavailable"}
                if binary.resolve() != Path(verified_binary):
                    return report | {"state": "degraded", "reason": "hook selects a different RTK executable"}
        if "declared_bundle_revision" in report:
            return report | {"state": "configured", "hook_binary_matches_pin": True}
    except (OSError, ValueError, AttributeError, TypeError):
        return report | {"state": "degraded", "reason": "settings or managed hook dependencies unavailable"}
    return report


BUNDLE_FILES = {
    "claude": ("rtk-claude.py", "rtk_artifacts.py", "rtk_output.py"),
    "opencode": (
        "rtk-opencode-profile.mjs",
        "rtk-opencode.mjs",
        "rtk-present.py",
        "rtk-recover.py",
        "rtk_artifacts.py",
        "rtk_output.py",
    ),
    "openclaw_runtime": (
        "bin/opencode-deepseek.sh",
        "control-plane/openclaw-fleet/cli.mjs",
        "control-plane/openclaw-fleet/index.js",
        "control-plane/openclaw-fleet/graph-admission.mjs",
        "control-plane/openclaw-fleet/graph-harness.mjs",
        "control-plane/openclaw-fleet/graph-worker.mjs",
        "control-plane/openclaw-fleet/provider-relay.mjs",
        "control-plane/openclaw-fleet/openclaw.plugin.json",
        "control-plane/openclaw-fleet/package.json",
        "control-plane/rtk-claude.py",
        "control-plane/rtk-metrics.py",
        "control-plane/rtk-opencode.mjs",
        "control-plane/rtk-present.py",
        "control-plane/rtk-recover.py",
        "control-plane/rtk_artifacts.py",
        "control-plane/rtk_claude_observations.py",
        "control-plane/rtk_output.py",
        "policies/operational-prompt-hydration.md",
    ),
}


GATEWAY_JOURNAL = "control-plane/rtk-telemetry-journal.mjs"
CONTEXT_GRAPH_MANIFEST = "config/context-graph-runtime.json"


def context_bundle_files(revision):
    result = subprocess.run(
        ["git", "cat-file", "blob", f"{revision}:{CONTEXT_GRAPH_MANIFEST}"],
        cwd=ROOT,
        env=git_environment(),
        capture_output=True,
        timeout=5,
    )
    if result.returncode != 0:
        tree = subprocess.run(
            ["git", "ls-tree", "-z", revision, "--", CONTEXT_GRAPH_MANIFEST],
            cwd=ROOT,
            env=git_environment(),
            capture_output=True,
            timeout=5,
        )
        if tree.returncode or tree.stdout:
            raise ValueError("Cannot establish whether the context manifest exists")
        return []
    paths = read_json(result.stdout)["files"]
    if (
        not isinstance(paths, list)
        or not paths
        or len(paths) > 32
        or not all(isinstance(path, str) for path in paths)
        or len(set(paths)) != len(paths)
        or CONTEXT_GRAPH_MANIFEST in paths
        or any(
            not isinstance(path, str)
            or not re.fullmatch(
                r"(?:bin/[a-z0-9-]+\.ts|bin/context-graph-socket\.mjs|bin/workflow-fallback\.py|config/[a-z0-9-]+\.json|control-plane/context-opencode\.mjs|schemas/orchestration-run\.schema\.json)",
                path,
            )
            for path in paths
        )
    ):
        raise ValueError("Invalid context graph runtime manifest")
    return [CONTEXT_GRAPH_MANIFEST, *paths]


def verify_bundle(kind, revision, directory):
    if not isinstance(revision, str) or not re.fullmatch(r"[0-9a-f]{40}", revision):
        return {"state": "unavailable", "reason": "No managed revision declared"}
    if directory.is_symlink():
        return {"state": "unavailable", "reason": "Bundle directory is a symbolic link"}
    files = {name: name if kind == "openclaw_runtime" else f"control-plane/{name}" for name in BUNDLE_FILES[kind]}
    candidate_files = list(files.values())
    if kind == "openclaw_runtime":
        try:
            files.update({path: path for path in context_bundle_files(revision)})
        except (OSError, ValueError, TypeError, KeyError, subprocess.SubprocessError):
            return {"state": "unavailable", "reason": "Invalid context graph runtime manifest"}
        candidate_files = [*files, GATEWAY_JOURNAL]
    unavailable = {"state": "unavailable", "reason": "Declared revision or bundle file absent from checkout"}
    try:
        tree = subprocess.check_output(
            ["git", "ls-tree", "-z", revision, "--", *candidate_files],
            cwd=ROOT,
            env=git_environment(),
            stderr=subprocess.PIPE,
            timeout=5,
        )
    except (OSError, subprocess.SubprocessError):
        return unavailable
    modes = {}
    for entry in tree.split(b"\0"):
        if entry:
            meta, path = entry.split(b"\t", 1)
            modes[os.fsdecode(path)] = meta.split(b" ", 1)[0]
    if kind == "openclaw_runtime" and GATEWAY_JOURNAL in modes:
        files[GATEWAY_JOURNAL] = GATEWAY_JOURNAL
    if any(modes.get(path) not in {b"100644", b"100755"} for path in files.values()):
        return unavailable

    mismatches = []
    for name, source_path in files.items():
        try:
            source = subprocess.run(
                ["git", "cat-file", "blob", f"{revision}:{source_path}"],
                cwd=ROOT,
                env=git_environment(),
                capture_output=True,
                timeout=5,
            )
        except (OSError, subprocess.SubprocessError):
            return {"state": "unavailable", "reason": "Unable to read committed bundle"}
        if source.returncode != 0:
            return unavailable
        try:
            parts = Path(name).parts
            if any(directory.joinpath(*parts[:index]).is_symlink() for index in range(1, len(parts))):
                mismatches.append(name)
                continue
            flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
            with os.fdopen(os.open(directory / name, flags), "rb") as installed:
                info = os.fstat(installed.fileno())
                expected_executable = modes[source_path] == b"100755"
                if (
                    stat.S_ISREG(info.st_mode)
                    and not info.st_mode & 0o022
                    and bool(info.st_mode & stat.S_IXUSR) == expected_executable
                    and installed.read(len(source.stdout) + 1) == source.stdout
                ):
                    continue
        except OSError:
            pass
        mismatches.append(name)
    return {"state": "drift" if mismatches else "verified", "files": len(files), "mismatches": mismatches}


def opencode_bash_rule(permission):
    """Summarize the last applicable declaration without disclosing command patterns."""
    actions = ("allow", "ask", "deny")
    if permission is None:
        return "undeclared"
    if not isinstance(permission, dict):
        return permission if permission in actions else "unknown"
    for tool, rule in reversed(permission.items()):
        # Match the OpenCode wildcard rule for an optional trailing argument.
        tool = tool.replace("\\", "/")
        optional_suffix = tool.endswith(" *")
        prefix = tool[:-2] if optional_suffix else tool
        pattern = re.escape(prefix).replace(r"\*", ".*").replace(r"\?", ".")
        if optional_suffix:
            pattern += "( .*)?"
        flags = re.DOTALL | (re.IGNORECASE if os.name == "nt" else 0)
        if not re.fullmatch(pattern, "bash", flags):
            continue
        if isinstance(rule, dict):
            if not rule:
                continue
            command, action = next(reversed(rule.items()))
            if action not in actions:
                return "unknown"
            return action if command == "*" else "scoped"
        return rule if rule in actions else "unknown"
    return "undeclared"


def inspect_opencode_runtime(executable):
    """Read only resolved configuration from the selected launcher and working directory."""
    binary = shutil.which(executable)
    if not binary:
        return {"state": "unavailable", "reason": "OpenCode executable unavailable"}
    limit = 1024 * 1024
    try:
        with tempfile.TemporaryFile() as output:
            probe = subprocess.run([binary, "debug", "config"], stdout=output, stderr=subprocess.DEVNULL, timeout=12)
            if probe.returncode != 0:
                return {"state": "unavailable", "reason": "OpenCode configuration query failed"}
            output.seek(0)
            raw = output.read(limit + 1)
        if len(raw) > limit:
            raise ValueError("resolved configuration exceeds probe limit")
        config = read_json(raw)
        bash = opencode_bash_rule(config.get("permission"))
        plugins, enabled = opencode_plugins(config)
        ids = {
            "rtk-opencode.mjs": "emdash-rtk-output",
            "rtk-opencode-profile.mjs": "emdash-rtk-profile",
            "emdash-rtk-profile.js": "emdash-rtk-profile",
        }
        declared = any(enabled.get(ids.get(entry.rsplit("/", 1)[-1]), False) for entry in plugins)
        return {"state": "resolved", "bash_rule": bash, "rtk_plugin_referenced": declared}
    except (OSError, ValueError, AttributeError, subprocess.SubprocessError):
        return {"state": "unavailable", "reason": "OpenCode configuration query failed"}


def inspect_opencode_session(database, session):
    metrics = runpy.run_path(str(ROOT / "control-plane/rtk-metrics.py"))
    try:
        observations, _ = metrics["collect_events"](
            metrics["read_opencode_tree"](database, session),
            include_children=True,
        )
    except (OSError, ValueError, sqlite3.Error, AttributeError, TypeError, RecursionError):
        return {"state": "unavailable"}
    filtered = observations["classifications"]["filtered"]
    return {
        "state": "verified" if filtered else "no-filtered-evidence",
        "scope": "selected-native-session-tree",
        "bash_tool_events": observations["bash_tool_events"],
        "filtered_commands": filtered,
        "missing_receipts": observations["missing_receipts"],
    }


def inspect_paperclip_opencode_log(path):
    metrics = runpy.run_path(str(ROOT / "control-plane/rtk-metrics.py"))
    scope = "selected-retained-paperclip-opencode-log"
    try:
        observations, usage = metrics["collect_events"](
            metrics["read_paperclip_opencode_log"](path),
            include_shell_shapes=True,
        )
    except (OSError, ValueError, AttributeError, TypeError, RecursionError):
        return {"state": "unavailable", "scope": scope}
    filtered = observations["classifications"]["filtered"]
    return {
        "state": "verified" if filtered else "no-filtered-evidence",
        "scope": scope,
        "bash_tool_events": observations["bash_tool_events"],
        "classifications": observations["classifications"],
        "retained_shell_shapes": observations["retained_shell_shapes"],
        "confirmed_eligible_commands": observations["confirmed_eligible_commands"],
        "unqualified_by_raw_bytes": observations["unqualified_by_raw_bytes"],
        "provider_step_events": observations["provider_step_events"],
        "provider_steps_missing_usage": observations["provider_steps_missing_usage"],
        "actual_provider_usage": usage,
        "missing_receipts": observations["missing_receipts"],
        "raw_bytes_observed": observations["raw_bytes_observed"],
        "presented_bytes_observed": observations["presented_bytes_observed"],
    }


def inspect_claude_native_artifact(path):
    reader = runpy.run_path(str(ROOT / "control-plane/rtk-claude.py"))["read_persisted_stdout"]
    projects = Path(os.environ.get("CLAUDE_CONFIG_DIR") or Path.home() / ".claude") / "projects"
    unavailable = {"state": "unavailable", "scope": "selected-native-claude-artifact"}
    try:
        project, session, _, _ = path.relative_to(projects).parts
        transcript = projects / project / (session + ".jsonl")
        raw = reader(
            {"session_id": session, "transcript_path": str(transcript)},
            {"persistedOutputPath": str(path), "persistedOutputSize": path.lstat().st_size},
            b"",
        )
    except PermissionError:
        return unavailable | {"reason": "native artifact or ancestor permissions rejected"}
    except (OSError, ValueError):
        return unavailable
    if raw is None:
        return unavailable
    return {"state": "verified", "scope": "selected-native-claude-artifact", "bytes": len(raw)}


def inspect_claude_run(directory):
    from rtk_claude_observations import collect_claude_observations

    receipt = collect_claude_observations(directory)
    if not receipt:
        return {"state": "unavailable"}
    observations = receipt["adapterObservations"]
    filtered = observations["classifications"].get("filtered", 0)
    return {
        "state": "verified" if filtered else "no-filtered-evidence",
        "scope": "selected-retained-claude-run",
        "completed_bash_payloads": observations["observed_completed_bash_payloads"],
        "filtered_commands": filtered,
        "native_bash_failures": observations.get("observed_native_bash_failures", 0),
        **({"observed_provenance": receipt["provenance"]} if "provenance" in receipt else {}),
    }


def inspect_codex(executable):
    binary = shutil.which(executable)
    if not binary:
        return {"state": "unavailable", "reason": "Codex executable unavailable"}
    try:
        result = subprocess.run([binary, "--version"], capture_output=True, timeout=8)
    except (OSError, subprocess.SubprocessError):
        return {"state": "unavailable", "reason": "Codex version query failed"}
    match = re.fullmatch(rb"codex-cli ([0-9]+\.[0-9]+\.[0-9]+(?:-(?:alpha|beta|rc)\.[0-9]+)?)", result.stdout.strip())
    if result.returncode or not match:
        return {"state": "unavailable", "reason": "Codex version banner unrecognized"}
    version = match[1].decode("ascii")
    unsupported_versions = {
        "0.160.1",
        "0.172.0",
        "0.173.0",
        "0.175.0-alpha.1",
        "0.175.0-alpha.2",
        "0.175.0-alpha.3",
        "0.175.0-alpha.4",
        "0.175.0-alpha.5",
        "0.175.0-alpha.6",
        "0.175.0-alpha.7",
        "0.175.0-alpha.8",
    }
    boundary = "unsupported" if version in unsupported_versions else "unqualified"
    return {"state": "version-detected", "version": version, "automatic_boundary": boundary}


def inspect_codex_session(path, *, retained=True):
    limit = 32 * 1024 * 1024
    flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
    try:
        with os.fdopen(os.open(path, flags), "rb") as stream:
            supplied = stable_read(stream, limit)
    except OSError:
        return {"state": "unavailable"}
    metrics = runpy.run_path(str(ROOT / "control-plane/rtk-metrics.py"))
    counts = metrics["collect_codex_commands"](supplied.splitlines(), retained=retained)
    if retained:
        counts = counts["command_observations"]
    if not counts["completed_command_events"]:
        return {"state": "no-command-evidence"}
    return {
        "state": "observed-explicit-rtk" if counts["explicit_rtk_eligible"] else "no-explicit-rtk-evidence",
        "scope": "selected-retained-codex-session" if retained else "selected-codex-exec-events",
        "command_observations": counts,
    }


def inspect_codex_prompt(executable):
    binary = shutil.which(executable)
    if not binary:
        return {"state": "unavailable", "reason": "Codex executable unavailable"}
    marker = "EMDASH_RTK_DOCTOR_PROMPT"
    try:
        with tempfile.TemporaryDirectory(prefix="emdash-rtk-codex-doctor-") as directory:
            root = Path(directory)
            workspace = root / "workspace"
            workspace.mkdir()
            subprocess.run(
                ["git", "init", "-q", str(workspace)], env=git_environment(), check=True, capture_output=True, timeout=5
            )
            env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
            env["CODEX_SQLITE_HOME"] = str(root / "sqlite")
            with tempfile.TemporaryFile() as output:
                with subprocess.Popen(
                    [binary, "debug", "prompt-input", marker],
                    cwd=workspace,
                    env=env,
                    stdin=subprocess.DEVNULL,
                    stdout=output,
                    stderr=subprocess.DEVNULL,
                    start_new_session=True,
                ) as probe:
                    try:
                        code = probe.wait(timeout=12)
                    except subprocess.TimeoutExpired:
                        try:
                            os.killpg(probe.pid, signal.SIGKILL)
                        except ProcessLookupError:
                            pass
                        probe.wait()
                        return {"state": "degraded", "reason": "Codex prompt startup timed out"}
                output.seek(0)
                payload = output.read(1024 * 1024 + 1)
            if code == 0 and len(payload) <= 1024 * 1024:
                result = read_json(payload)
                if isinstance(result, list):
                    for item in result:
                        if isinstance(item, dict) and item.get("type") == "message" and item.get("role") == "user":
                            content = item.get("content")
                            if isinstance(content, list) and any(
                                isinstance(part, dict)
                                and part.get("type") == "input_text"
                                and part.get("text") == marker
                                for part in content
                            ):
                                return {"state": "rendered", "scope": "local-prompt"}
                    if all(isinstance(item, str) for item in result) and marker in result:
                        return {"state": "rendered", "scope": "local-prompt"}
    except (OSError, ValueError, subprocess.SubprocessError):
        pass
    return {"state": "unavailable", "reason": "Codex prompt probe did not return a valid result"}


def inspect_antigravity(executable, model):
    binary = shutil.which(executable)
    if not binary:
        return {"state": "unavailable", "reason": "Antigravity executable unavailable"}
    try:
        version = subprocess.run([binary, "--version"], capture_output=True, text=True, timeout=8)
    except (OSError, UnicodeError, subprocess.SubprocessError):
        return {"state": "unavailable", "reason": "Antigravity version query failed"}
    result = {"requested_model": model, "automatic_boundary": "unqualified"}
    banner = version.stdout.strip()
    if version.returncode == 0 and re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", banner):
        result["version"] = banner
        if banner in {"1.5.20", "1.5.22"}:
            # Neither version supports replacing a completed PostToolUse result.
            result["automatic_boundary"] = "unsupported"
    try:
        catalog = subprocess.run([binary, "models"], capture_output=True, text=True, timeout=12)
    except (OSError, UnicodeError, subprocess.SubprocessError):
        return result | {"state": "unavailable", "reason": "Antigravity catalog query failed"}
    if catalog.returncode != 0:
        return result | {"state": "unavailable", "reason": "Antigravity catalog query failed"}
    identifiers = {
        identifier
        for line in catalog.stdout.splitlines()
        for identifier, separator, label in [line.partition("\t")]
        if separator and label.strip() and re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}", identifier)
    }
    if not identifiers:
        return result | {"state": "unavailable", "reason": "Antigravity catalog format unrecognized"}
    return result | {"state": "listed" if model in identifiers else "model-missing", "catalog_size": len(identifiers)}


def process_environment_value(environ, name):
    data = read_file(environ)
    key = name.encode() + b"="
    values = [os.fsdecode(entry[len(key) :]) for entry in data.split(b"\0") if entry.startswith(key)]
    return values[0] if len(values) == 1 else None


def inspect_runtime_binary(environ, verified_binary):
    try:
        path = process_environment_value(environ, "PATH")
        if not path:
            return {"state": "unqualified", "reason": "process PATH unavailable"}
        if any(not Path(entry).is_absolute() for entry in path.split(os.pathsep)):
            return {"state": "unqualified", "reason": "process PATH contains relative entries"}
        selected = shutil.which("rtk", path=path)
        if not selected:
            return {"state": "unconfigured", "reason": "process PATH does not resolve RTK"}
        if verified_binary is None:
            return {"state": "unqualified", "reason": "verified RTK binary unavailable"}
        return {"state": "verified" if Path(selected).resolve() == Path(verified_binary) else "drifted"}
    except (OSError, ValueError):
        return {"state": "unavailable", "reason": "process environment unavailable"}


def inspect_openclaw(config, environ):
    """Compare the managed plugin path and a running gateway's RTK pin."""
    try:
        plugins = read_json(read_file(config))["plugins"]
        allow = plugins.get("allow", [])
        deny = plugins.get("deny", [])
        if any(
            not isinstance(ids, list) or not all(isinstance(item, str) and item.strip() for item in ids)
            for ids in (allow, deny)
        ):
            raise ValueError("invalid plugin selection")
        if (
            plugins.get("enabled", True) is not True
            or "fleet-cli" in deny
            or (allow and "fleet-cli" not in allow)
            or plugins.get("entries", {}).get("fleet-cli", {}).get("enabled", True) is not True
        ):
            return {"state": "unqualified", "reason": "managed gateway plugin excluded"}
        paths = plugins["load"]["paths"]
        if not isinstance(paths, list) or not all(isinstance(path, str) and path for path in paths):
            raise ValueError("invalid gateway plugin paths")
        base = Path.home() / ".local/share/emdash-rtk-openclaw"
        managed = [Path(path) for path in paths if base in Path(path).parents]
        if len(managed) != 1:
            return {"state": "unqualified", "reason": "expected one managed gateway plugin path"}
        plugin = managed[0]
        revision, *suffix = plugin.relative_to(base).parts
        if suffix != ["control-plane", "openclaw-fleet"] or not re.fullmatch(r"[a-f0-9]{40}", revision):
            return {"state": "unqualified", "reason": "unknown managed gateway plugin layout"}
        pin = process_environment_value(environ, "EMDASH_RTK_RUNTIME_ROOT")
        report = {"plugin_revision": revision}
        if not pin:
            return report | {"state": "unqualified", "reason": "expected one running RTK bundle pin"}
        runtime = Path(pin)
        if runtime.parent != base or not re.fullmatch(r"[a-f0-9]{40}", runtime.name):
            return report | {"state": "unqualified", "reason": "running RTK pin is outside the managed bundle layout"}
        return report | {
            "state": "aligned" if runtime == base / revision else "drifted",
            "runtime_revision": runtime.name,
        }
    except (OSError, ValueError, TypeError, KeyError, AttributeError):
        return {"state": "unavailable", "reason": "gateway configuration or process environment unavailable"}


def inspect_filter_trust(project, binary):
    if binary is None:
        return {"state": "degraded", "reason": "archive-verified RTK required"}
    try:
        project = project.resolve(strict=True)
        if not project.is_dir():
            raise ValueError("expected a project directory")
        source = project / ".rtk" / "filters.toml"
        if source.parent.is_symlink() or (source.parent.exists() and not source.parent.is_dir()):
            raise ValueError("invalid project filter directory")
        if not os.path.lexists(source):
            return {"state": "absent"}
        contents = read_file(source, nofollow=True)
        result = subprocess.run([binary, "trust", "--list"], cwd=project, capture_output=True, timeout=5)
        if result.returncode or len(result.stdout) > 1024 * 1024:
            raise ValueError("trust listing unavailable")
        listing = result.stdout.decode("utf-8")
        if listing != "No trusted filters.\n" and not listing.startswith("Trusted filters:\n"):
            raise ValueError("trust listing format unknown")
        entries = re.findall(
            r"(?m)^  " + re.escape(str(source)) + r" \(trusted [^\r\n]+\)\n    sha256:([0-9a-f]{64})$", listing
        )
        digest = hashlib.sha256(contents).hexdigest()
        if len(entries) > 1 or read_file(source, nofollow=True) != contents:
            raise ValueError("ambiguous or changed filter evidence")
        if not entries:
            return {"state": "untrusted", "sha256": digest}
        return {"state": "trusted" if entries[0] == digest else "drifted", "sha256": digest}
    except (OSError, ValueError, subprocess.SubprocessError):
        return {"state": "degraded", "reason": "filter file or trust listing unavailable"}


def inspect_recovery_root(directory):
    try:
        root = Artifacts(directory, create=False)
        with tempfile.TemporaryDirectory(prefix=".doctor-", dir=root.directory) as probe:
            store = Artifacts(probe, create=False)
            payload = b"RTK doctor recovery probe\n"
            if store.recover(store.retain(payload)) != payload:
                return {"state": "degraded", "reason": "recovery round trip differed"}
    except FileNotFoundError:
        return {"state": "degraded", "reason": "recovery root or probe unavailable"}
    except PermissionError:
        return {"state": "degraded", "reason": "recovery root or probe is not private and accessible"}
    except OSError:
        return {"state": "degraded", "reason": "recovery storage round trip failed"}
    return {"state": "verified", "scope": "isolated child store as current user"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rtk")
    parser.add_argument(
        "--candidate", action="store_true", help="Verify the staged release candidate instead of the active pin"
    )
    provenance = parser.add_mutually_exclusive_group()
    provenance.add_argument("--archive", type=selected_path)
    provenance.add_argument(
        "--cache",
        type=selected_path,
        nargs="?",
        const=True,
    )
    parser.add_argument(
        "--filter-project",
        type=selected_path,
        help="Compare the project-local filter digest with the pinned RTK trust listing",
    )
    parser.add_argument(
        "--recovery-root",
        type=selected_path,
        help="Verify a private recovery root using an isolated temporary child store",
    )
    parser.add_argument(
        "--opencode-config",
        type=selected_path,
        metavar="FILE",
        help="Inspect this OpenCode JSON or JSONC file and its sibling plugin directory",
    )
    parser.add_argument(
        "--opencode-session-db", type=selected_path, help="Read observed RTK coverage from a local OpenCode database"
    )
    parser.add_argument(
        "--opencode-root-session", metavar="ID", help="Select one retained OpenCode session tree for the coverage probe"
    )
    parser.add_argument(
        "--paperclip-opencode-log",
        type=selected_path,
        help="Inspect RTK coverage from one retained private Paperclip OpenCode log",
    )
    parser.add_argument(
        "--opencode-runtime",
        metavar="EXECUTABLE",
        help="Query resolved OpenCode configuration through this launcher in the current directory",
    )
    parser.add_argument(
        "--codex-runtime",
        metavar="EXECUTABLE",
        help="Report whether the installed Codex version has a qualified automatic RTK boundary",
    )
    codex_evidence = parser.add_mutually_exclusive_group()
    codex_evidence.add_argument(
        "--codex-session-file",
        type=selected_path,
        help="Inspect explicit RTK use in one private retained Codex session",
    )
    codex_evidence.add_argument(
        "--codex-events-file",
        type=selected_path,
        help="Inspect explicit RTK use in one private codex exec --json transcript",
    )
    parser.add_argument(
        "--codex-prompt-check",
        action="store_true",
        help="Check local prompt startup through --codex-runtime without a model turn",
    )
    parser.add_argument("--claude-settings", type=selected_path)
    parser.add_argument(
        "--claude-native-artifact",
        type=selected_path,
        help="Verify access to one native persisted Claude Bash artifact without emitting its content",
    )
    parser.add_argument(
        "--claude-run-dir", type=selected_path, help="Inspect RTK coverage from one retained private Claude run"
    )
    parser.add_argument("--openclaw-config", type=selected_path)
    parser.add_argument("--openclaw-pid", type=int, help="Current Linux gateway main PID")
    parser.add_argument("--runtime-pid", type=int, help="Check the selected Linux process PATH for pinned RTK")
    parser.add_argument("--antigravity", default="agy", help="Antigravity CLI for an optional catalog check")
    parser.add_argument("--gemini-model", help="Check whether this exact model is in the Antigravity catalog")
    parser.add_argument(
        "--require-declarations",
        action="store_true",
        help="Require all explicitly selected profile declarations to be configured",
    )
    parser.add_argument(
        "--verify-bundles",
        action="store_true",
        help="Compare selected managed profile files with the declared local Git revision",
    )
    args = parser.parse_args()
    for name, value in vars(args).items():
        if isinstance(value, str) and not value.strip():
            parser.error(f"--{name.replace('_', '-')} requires a nonempty value")
    if bool(args.opencode_session_db) != bool(args.opencode_root_session):
        parser.error("--opencode-session-db and --opencode-root-session are required together")
    if args.codex_prompt_check and not args.codex_runtime:
        parser.error("--codex-prompt-check requires --codex-runtime")
    if args.runtime_pid is not None and args.runtime_pid < 1:
        parser.error("--runtime-pid requires a positive process ID")
    if bool(args.openclaw_config) != bool(args.openclaw_pid) or (
        args.openclaw_pid is not None and args.openclaw_pid < 1
    ):
        parser.error("--openclaw-config requires a positive --openclaw-pid and vice versa")
    native_profile = args.opencode_config or args.claude_settings
    if args.require_declarations and not native_profile:
        parser.error("--require-declarations requires a selected Claude or OpenCode profile")
    if args.verify_bundles and not (native_profile or args.openclaw_config):
        parser.error("--verify-bundles requires a selected profile or OpenClaw gateway")
    if args.gemini_model and not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}", args.gemini_model):
        parser.error("--gemini-model must be a model identifier")
    pinned_release = (PIN["VERSION"], PIN["SOURCE_REVISION"], PIN["ARTIFACTS"])
    release = PIN["CANDIDATE"] if args.candidate else pinned_release
    version, _, artifacts = release
    target = artifacts.get((platform.system(), platform.machine()))
    if args.candidate and target is None:
        parser.error("no staged candidate for this platform and architecture")
    binary = args.rtk or "rtk"
    if args.candidate and args.rtk is None:
        binary = str(Path.home() / ".local/share/emdash-rtk" / f"{version}-{target[1]}" / "rtk")
    archive = args.archive
    if args.cache and target:
        cache = Path.home() / ".cache" / "emdash-rtk" / version if args.cache is True else args.cache
        archive = cache / f"rtk-oss-{target[0]}.tar.gz"
    receipt = {
        "binary": inspect_binary(binary, archive, release),
        "policy_sha256": hashlib.sha256((ROOT / "policies/operational-prompt-hydration.md").read_bytes()).hexdigest(),
    }
    if args.filter_project:
        binary = receipt["binary"]
        verified = binary["path"] if binary["state"] == "installed" else None
        receipt["filter_trust"] = inspect_filter_trust(args.filter_project, verified)
    if args.recovery_root:
        receipt["recovery_storage"] = inspect_recovery_root(args.recovery_root)
    if args.runtime_pid:
        binary = receipt["binary"]
        verified = binary["path"] if binary["state"] == "installed" else None
        receipt["runtime_binary"] = inspect_runtime_binary(Path(f"/proc/{args.runtime_pid}/environ"), verified)
    if args.openclaw_config:
        receipt["openclaw_runtime"] = inspect_openclaw(
            args.openclaw_config,
            Path(f"/proc/{args.openclaw_pid}/environ"),
        )
    if args.opencode_config:
        receipt["opencode"] = inspect_opencode(args.opencode_config)
    if args.opencode_session_db:
        receipt["opencode_session"] = inspect_opencode_session(args.opencode_session_db, args.opencode_root_session)
    if args.paperclip_opencode_log:
        receipt["paperclip_opencode_log"] = inspect_paperclip_opencode_log(args.paperclip_opencode_log)
    if args.opencode_runtime:
        receipt["opencode_runtime"] = inspect_opencode_runtime(args.opencode_runtime)
    if args.codex_runtime:
        receipt["codex_runtime"] = inspect_codex(args.codex_runtime)
    if codex_source := args.codex_session_file or args.codex_events_file:
        receipt["codex_session"] = inspect_codex_session(codex_source, retained=bool(args.codex_session_file))
    if args.codex_prompt_check:
        receipt["codex_prompt_startup"] = inspect_codex_prompt(args.codex_runtime)
    if args.claude_native_artifact:
        receipt["claude_native_artifact"] = inspect_claude_native_artifact(args.claude_native_artifact)
    if args.claude_run_dir:
        receipt["claude_run"] = inspect_claude_run(args.claude_run_dir)
    if args.claude_settings:
        binary = receipt["binary"]
        verified_binary = binary["path"] if binary["state"] == "installed" else None
        receipt["claude"] = inspect_claude(args.claude_settings, verified_binary)
    if args.gemini_model:
        receipt["antigravity_catalog"] = inspect_antigravity(args.antigravity, args.gemini_model)
    if args.verify_bundles:
        for kind in BUNDLE_FILES:
            if kind not in receipt:
                continue
            profile = receipt[kind]
            if kind == "openclaw_runtime":
                revision = profile.get("plugin_revision")
                root = Path.home() / ".local/share/emdash-rtk-openclaw"
            else:
                declaration = profile["managed_activation"] if kind == "opencode" else profile
                revision = declaration.get("declared_bundle_revision")
                root = Path.home() / f".local/share/emdash-rtk-{kind}-profile"
            directory = root / (revision or "")
            if kind == "claude" and (layout := profile.get("bundle_layout")):
                directory = Path.home().joinpath(".local/share", layout, revision, *CLAUDE_BUNDLE_LAYOUTS[layout])
            profile["bundle_integrity"] = verify_bundle(kind, revision, directory)
    print(json.dumps(receipt, indent=2))
    if args.filter_project and receipt["filter_trust"]["state"] not in ("absent", "trusted"):
        return 1
    if args.recovery_root and receipt["recovery_storage"]["state"] != "verified":
        return 1
    if args.runtime_pid and receipt["runtime_binary"]["state"] != "verified":
        return 1
    if args.openclaw_config and receipt["openclaw_runtime"]["state"] != "aligned":
        return 1
    if args.codex_runtime and receipt["codex_runtime"]["state"] != "version-detected":
        return 1
    if codex_source and receipt["codex_session"]["state"] != "observed-explicit-rtk":
        return 1
    if args.codex_prompt_check and receipt["codex_prompt_startup"]["state"] != "rendered":
        return 1
    if args.claude_native_artifact and receipt["claude_native_artifact"]["state"] != "verified":
        return 1
    if args.claude_run_dir and receipt["claude_run"]["state"] != "verified":
        return 1
    if args.opencode_session_db and receipt["opencode_session"]["state"] != "verified":
        return 1
    if args.paperclip_opencode_log and receipt["paperclip_opencode_log"]["state"] != "verified":
        return 1
    if args.opencode_runtime and receipt["opencode_runtime"]["state"] != "resolved":
        return 1
    if args.gemini_model and receipt["antigravity_catalog"]["state"] != "listed":
        return 1
    if receipt["binary"]["state"] != "installed":
        return 1
    if args.verify_bundles and any(
        receipt[kind]["bundle_integrity"]["state"] != "verified" for kind in BUNDLE_FILES if kind in receipt
    ):
        return 1
    if args.require_declarations and any(
        receipt[key]["state"] != "configured" or receipt[key]["disabled_in_probe_environment"]
        for key in ("opencode", "claude")
        if key in receipt
    ):
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
