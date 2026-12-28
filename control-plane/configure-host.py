#!/usr/bin/env python3
"""Prepare Linux fleet settings without replacing owner guidance or authentication."""

import json
import os
import platform
import re
import secrets
import shutil
import stat
import tempfile
from pathlib import Path

from skill_links import synchronize


def read_regular(path):
    try:
        info = path.lstat()
    except FileNotFoundError:
        return None
    if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1:
        raise ValueError(f"Expected unlinked regular file: {path.name}")
    return path.read_bytes()


def publish(path, data, prior, mode=0o600):
    """Stage beside the target. Never truncate a destination or overwrite a new file."""
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    if read_regular(path) != prior:
        raise ValueError(f"File changed during setup: {path.name}")
    if data == prior:
        if stat.S_IMODE(path.stat().st_mode) != mode:
            path.chmod(mode)
        return
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
        stage = Path(handle.name)
        try:
            handle.write(data)
            handle.flush()
            os.fchmod(handle.fileno(), mode)
            os.fsync(handle.fileno())
            if prior is None:
                os.link(stage, path)
            else:
                os.replace(stage, path)
        finally:
            stage.unlink(missing_ok=True)


def unique_fields(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("Duplicate configuration key")
    return result


def load_settings(path):
    prior = read_regular(path)
    settings = {} if prior is None else json.loads(prior.decode("utf-8"), object_pairs_hook=unique_fields)
    if not isinstance(settings, dict):
        raise ValueError("Expected a configuration object")
    return prior, settings


def encode(settings):
    return (json.dumps(settings, indent=2, allow_nan=False) + "\n").encode()


def merge_defaults(settings, defaults):
    for key, value in defaults.items():
        if key not in settings:
            settings[key] = value
        elif isinstance(value, dict) and isinstance(settings[key], dict):
            merge_defaults(settings[key], value)


def extend_list(settings, key, item):
    items = settings.setdefault(key, [])
    if not isinstance(items, list) or not all(isinstance(entry, str) for entry in items):
        raise ValueError("Expected a list of names or paths")
    if item not in items:
        items.append(item)


def gateway_settings(config, workspace, root, fleet):
    gateway = config.setdefault("gateway", {})
    gateway.update({"mode": "local", "bind": "loopback", "port": 18789})
    if "auth" not in gateway:
        gateway["auth"] = {"mode": "token", "token": secrets.token_urlsafe(40)}
    agents = config.setdefault("agents", {})
    agents.setdefault("ownership", "explicit")
    merge_defaults(
        agents.setdefault("defaults", {}),
        {
            "workspace": str(workspace),
            "model": {"primary": "fleet-cli/codex"},
            "models": {"fleet-cli/codex": {}, "fleet-cli/claude": {}, "fleet-cli/deepseek": {}},
            "timeoutSeconds": 3600,
            "maxConcurrent": 6,
            "systemAgent": {"agentId": "main"},
            "heartbeat": {"every": "0m"},
        },
    )
    entries = agents.setdefault("entries", {})
    legacy_agents = agents.pop("list", [])
    if not isinstance(legacy_agents, list) or not isinstance(entries, dict):
        raise ValueError("Invalid OpenClaw agent configuration")
    for legacy in legacy_agents:
        if not isinstance(legacy, dict) or not isinstance(legacy.get("id"), str) or not legacy["id"].strip():
            raise ValueError("Invalid legacy agent")
        entry = dict(legacy)
        agent_id = entry.pop("id")
        entry.pop("default", None)
        merge_defaults(entries.setdefault(agent_id, {}), entry)
    entries.setdefault("main", {"workspace": str(workspace)})
    for project in fleet["projects"]:
        entries.setdefault(
            project["agent"],
            {
                "workspace": str(workspace.parent / "repos" / project["repository"].split("/")[-1]),
                "model": {"primary": "fleet-cli/codex"},
            },
        )
    merge_defaults(
        config.setdefault("tools", {}), {"sessions": {"visibility": "all"}, "agentToAgent": {"enabled": True}}
    )
    extend_list(config.setdefault("skills", {}).setdefault("load", {}), "extraDirs", str(root))
    plugins = config.setdefault("plugins", {})
    extend_list(plugins, "allow", "fleet-cli")
    extend_list(plugins.setdefault("load", {}), "paths", str(root / "control-plane/openclaw-fleet"))
    plugins.setdefault("entries", {}).setdefault("fleet-cli", {}).setdefault("enabled", True)


def opencode_settings(settings):
    settings.setdefault("$schema", "https://opencode.ai/config.json")
    settings.setdefault("model", "litellm/deepseek-v4-pro")
    settings.setdefault("small_model", "litellm/hybrid-coder")
    providers = settings.setdefault("provider", {})
    providers.setdefault(
        "litellm",
        {
            "npm": "@ai-sdk/openai-compatible",
            "name": "Fleet LiteLLM",
            "options": {"baseURL": "https://llm.megabyte.space/v1", "apiKey": "{env:LITELLM_API_KEY}"},
            "models": {name: {"name": name} for name in ("deepseek-v4-pro", "hybrid-coder", "deepseek-flash")},
        },
    )
    providers.setdefault(
        "deepseek",
        {
            "npm": "@ai-sdk/openai-compatible",
            "name": "DeepSeek Direct",
            "options": {"baseURL": "https://api.deepseek.com/v1", "apiKey": "{env:DEEPSEEK_API_KEY}"},
            "models": {"deepseek-chat": {"name": "DeepSeek Chat"}, "deepseek-reasoner": {"name": "DeepSeek Reasoner"}},
        },
    )


def create_once(path, text, mode=0o600):
    if not path.is_symlink() and not path.exists():
        publish(path, text.encode(), None, mode)


def configure(home, root):
    for name in (".config", ".config/agent-fleet", ".config/opencode", ".claw-router", ".openclaw"):
        if (home / name).is_symlink():
            raise ValueError("Managed settings directories must not be linked")
    fleet = json.loads((root / "control-plane/fleet.json").read_text())
    identity_path = home / ".config/agent-fleet/machine.json"
    original, identity = load_settings(identity_path)
    machine_id = os.environ.get("FLEET_MACHINE_ID", identity.get("machineId", "linux-" + platform.node()))
    if not isinstance(machine_id, str) or not re.fullmatch(r"[a-zA-Z0-9-]+", machine_id):
        raise ValueError("Invalid machine identity")
    profile = root / "machines" / (machine_id + ".md")
    identity.update(
        {
            "machineId": machine_id,
            "profile": str(profile),
            "skillsRepository": "heymegabyte/agent-skills",
            "preferredSetupAgent": "codex",
        }
    )
    updates = [(identity_path, encode(identity), original)]
    accounts = []
    router = home / ".claw-router/config.json"
    original, settings = load_settings(router)
    if original is not None:
        registered = settings["accounts"]
        if not isinstance(registered, list) or not all(isinstance(a["name"], str) for a in registered):
            raise ValueError("Invalid account registry")
        for index in range(1, 4):
            name = f"claude-{index}"
            if any(account["name"] == name for account in registered):
                continue
            directory = router.parent / "accounts" / name
            accounts.append(directory)
            registered.append(
                {
                    "name": name,
                    "provider": "claude",
                    "kind": "subscription",
                    "configDir": str(directory),
                    "enabled": False,
                    "email": None,
                    "plan": "unknown",
                    "lastUsed": 0,
                    "usagePct": None,
                }
            )
        updates.append((router, encode(settings), original))

    workspace = home / "ai/workspace"
    path = home / ".openclaw/openclaw.json"
    original, config = load_settings(path)
    gateway_settings(config, workspace, root, fleet)
    updated = encode(config)
    backup = path.with_name("openclaw.pre-fleet.json")
    saved = read_regular(backup)
    if saved is not None:
        updates.append((backup, saved, saved))
    elif original is not None and original != updated:
        updates.append((backup, original, None))
    updates.append((path, updated, original))

    opencode = home / ".config/opencode/opencode.json"
    owner_config = opencode.with_suffix(".jsonc")
    if not owner_config.exists() and not owner_config.is_symlink():
        original, settings = load_settings(opencode)
        opencode_settings(settings)
        updates.append((opencode, encode(settings), original))

    for directory in accounts:
        directory.mkdir(parents=True, exist_ok=True, mode=0o700)
    for target, data, prior in updates:
        publish(target, data, prior)

    create_once(
        profile,
        f"# {machine_id}\n\nPersistent Linux development host.\n\n"
        "Read control-plane/FLEET.md for current provider policy. Preserve official authentication.\n\n"
        f"Observed hostname: {platform.node()}. Architecture: {platform.machine()}.\n",
        0o644,
    )
    instructions = (
        "Read ~/.config/agent-fleet/machine.json and its profile first. "
        f"Read {root}/control-plane/FLEET.md for runtime routing and persistent state. "
        "Preserve official authentication. Never print secrets.\n"
    )
    for target in (home / ".codex/AGENTS.md", home / ".claude/CLAUDE.md", workspace / "AGENTS.md"):
        create_once(target, instructions)

    synchronize(root, home)
    install_links(home, root)


def install_links(home, root):
    commands = home / ".claude/commands"
    commands.mkdir(parents=True, exist_ok=True)
    for source in (root / "commands").glob("*.md"):
        link = commands / source.name
        if not link.exists() and not link.is_symlink():
            link.symlink_to(source)
    local_bin = home / ".local/bin"
    local_bin.mkdir(parents=True, exist_ok=True)
    for name, source in [
        ("fleet-account-login", root / "bin/fleet-account-login.sh"),
        ("fleet-infisical-setup", root / "bin/fleet-infisical-setup.py"),
        ("fleet-secret-import", root / "bin/fleet-secret-import.py"),
    ]:
        link = local_bin / name
        if not link.exists() and not link.is_symlink():
            link.symlink_to(source)
    if not shutil.which("get-secret"):
        source = root / "bin/fleet-get-secret.py"
        link = local_bin / "get-secret"
        if not link.exists() and not link.is_symlink():
            link.symlink_to(source)
    app = home / "ai/repos/agent.megabyte.space"
    units = home / ".config/systemd/user"
    units.mkdir(parents=True, exist_ok=True)
    if (app / "server.py").exists():
        link = local_bin / "fleet-ui-open"
        if not link.exists() and not link.is_symlink():
            link.symlink_to(app / "open-ui.py")
        create_once(
            units / "agent-fleet-ui.service",
            f'''[Unit]
Description=Megabyte authenticated local fleet UI
After=network-online.target

[Service]
WorkingDirectory={app}
ExecStart=/usr/bin/python3 "{app}/server.py"
Environment="PATH={home}/.local/bin:{home}/ai/tools/bin:{home}/.volta/bin:/usr/local/bin:/usr/bin:/bin"
Restart=on-failure
RestartSec=5
UMask=0077

[Install]
WantedBy=default.target
''',
        )
    create_once(
        units / "agent-skills-sync.service",
        f'''[Unit]
Description=Synchronize canonical agent skills and derived search

[Service]
Type=oneshot
ExecStart=/usr/bin/python3 "{root}/control-plane/sync-skills.py"
Environment="PATH={home}/.local/bin:{home}/ai/tools/bin:{home}/.volta/bin:/usr/local/bin:/usr/bin:/bin"
UMask=0077
''',
    )
    create_once(
        units / "agent-skills-sync.timer",
        """[Unit]
Description=Periodic canonical skill synchronization (not project scheduling)

[Timer]
OnBootSec=3m
OnUnitActiveSec=15m
RandomizedDelaySec=45s
Persistent=true

[Install]
WantedBy=timers.target
""",
    )


if __name__ == "__main__":
    os.umask(0o077)
    try:
        configure(Path.home(), Path(__file__).resolve().parents[1])
    except (ValueError, KeyError, TypeError, AttributeError, OSError) as error:
        raise SystemExit(
            f"Fleet setup stopped ({type(error).__name__}). Check configuration formats and paths."
        ) from None
    print("Configured fleet settings and skill links. Existing owner guidance was preserved.")
