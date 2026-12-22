"""Read one secret over verified HTTPS; never persist access tokens or responses."""

import json
import os
import shlex
import stat
import subprocess
import sys
from pathlib import Path
from urllib.parse import quote, urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener

sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
try:
    from fleet_infisical_origin import infisical_origin
finally:
    sys.path.pop(0)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise ValueError("Redirect refused")


def protected(path):
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK | os.O_NOCTTY)
    try:
        info = os.fstat(fd)
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
            raise ValueError("Private file requires owner-only permissions")
        with os.fdopen(fd, "r", encoding="utf-8", closefd=False) as stream:
            return stream.read()
    finally:
        os.close(fd)


def get(name):
    root = Path.home() / ".config/agent-fleet"
    config = root / "infisical.json"
    try:
        data = protected(config)
    except FileNotFoundError:
        return None
    c = json.loads(data)
    base = infisical_origin(c.get("url"))
    transport = c.get("transport", "https")
    folder = c.get("secretPath", "/")
    if transport not in ("cli", "https"):
        raise ValueError("Unsupported Infisical transport")
    for field in ("projectId", "environment"):
        value = c.get(field)
        if not isinstance(value, str) or not value.strip() or value != value.strip():
            raise ValueError("Invalid Infisical lookup scope")
    if not isinstance(folder, str) or not folder.startswith("/"):
        raise ValueError("Expected an absolute Infisical folder")
    credential_path = Path(c.get("credentialsFile", str(root / "infisical-credentials.json"))).expanduser()
    raw = protected(credential_path)
    if credential_path.suffix == ".env":
        fields = {}
        for line in raw.splitlines():
            key, sep, value = line.removeprefix("export ").partition("=")
            if sep and key.strip() in ("INFISICAL_UNIVERSAL_AUTH_CLIENT_ID", "INFISICAL_UNIVERSAL_AUTH_CLIENT_SECRET"):
                words = shlex.split(value, comments=True)
                if len(words) != 1:
                    raise ValueError("Invalid identity field")
                fields[key.strip()] = words[0]
        credentials = {
            "clientId": fields["INFISICAL_UNIVERSAL_AUTH_CLIENT_ID"],
            "clientSecret": fields["INFISICAL_UNIVERSAL_AUTH_CLIENT_SECRET"],
        }
    else:
        credentials = json.loads(raw)
    if transport == "cli":
        env = os.environ.copy()
        for key in ("INFISICAL_TOKEN", "GITHUB_ENV", "GITHUB_OUTPUT", "GITHUB_STEP_SUMMARY", "GITHUB_STATE"):
            env.pop(key, None)
        env.update(
            {
                "INFISICAL_UNIVERSAL_AUTH_CLIENT_ID": credentials["clientId"],
                "INFISICAL_UNIVERSAL_AUTH_CLIENT_SECRET": credentials["clientSecret"],
                "DO_NOT_TRACK": "1",
            }
        )
        common = ["--domain", base, "--silent", "--telemetry=false"]
        login = subprocess.run(
            ["infisical", "login", "--method=universal-auth", "--plain", *common],
            env=env,
            capture_output=True,
            text=True,
            timeout=20,
        )
        if login.returncode or not login.stdout.strip():
            raise ValueError("Infisical official CLI authentication failed")
        env = {**env, "INFISICAL_TOKEN": login.stdout.strip()}
        env.pop("INFISICAL_UNIVERSAL_AUTH_CLIENT_ID")
        env.pop("INFISICAL_UNIVERSAL_AUTH_CLIENT_SECRET")
        result = subprocess.run(
            [
                "infisical",
                "secrets",
                "get",
                name,
                "--plain",
                "--projectId",
                c["projectId"],
                "--env",
                c["environment"],
                "--path",
                folder,
                *common,
            ],
            env=env,
            capture_output=True,
            text=True,
            timeout=20,
        )
        if result.returncode:
            raise ValueError("Infisical official CLI lookup failed")
        return result.stdout.rstrip("\n")
    opener = build_opener(NoRedirect)

    def request(path, body=None, token=None):
        headers = {"Content-Type": "application/json"}
        if token:
            headers["Authorization"] = "Bearer " + token
        r = Request(base + path, data=json.dumps(body).encode() if body is not None else None, headers=headers)
        with opener.open(r, timeout=20) as response:
            return json.load(response)

    token = request("/api/v1/auth/universal-auth/login", credentials)["accessToken"]
    if not isinstance(token, str) or not token.strip():
        raise ValueError("Invalid provider token")
    query = urlencode(
        {
            "projectId": c["projectId"],
            "environment": c["environment"],
            "secretPath": folder,
            "type": "shared",
        }
    )
    result = request("/api/v4/secrets/" + quote(name, safe="") + "?" + query, token=token)
    secret = result.get("secret") if isinstance(result, dict) else None
    if (
        not isinstance(secret, dict)
        or secret.get("secretKey") != name
        or secret.get("type") != "shared"
        or secret.get("secretValueHidden") is not False
        or not isinstance(secret.get("secretValue"), str)
    ):
        raise ValueError("Invalid provider secret response")
    return secret["secretValue"]
