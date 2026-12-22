#!/usr/bin/env python3
"""Enroll a machine identity interactively without contacting the provider."""

import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
import fleet_enrollment as enrollment


def origin(value):
    error = "Use a trusted HTTPS origin without credentials, query or fragment."
    if not re.fullmatch(r"https://[^/?#@%\\\s\x00-\x1f\x7f]+/?", value):
        raise SystemExit(error)
    try:
        parsed = urlsplit(value)
        port = parsed.port
    except ValueError:
        raise SystemExit(error) from None
    if not parsed.hostname or port == 0 or parsed.netloc.endswith(":"):
        raise SystemExit(error)
    if ":" in parsed.hostname and not re.fullmatch(r"\[[0-9a-fA-F:.]+\](?::[0-9]+)?", parsed.netloc):
        raise SystemExit(error)
    if ":" not in parsed.hostname and not all(
        re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?", part) for part in parsed.hostname.split(".")
    ):
        raise SystemExit(error)
    return value.removesuffix("/")


def main():
    if len(sys.argv) != 1:
        raise SystemExit("Usage: fleet-infisical-setup")
    config = "infisical.json"
    credentials = "infisical-credentials.json"
    with enrollment.destination() as directory:
        enrollment.require_absent(directory, config, credentials)
        base = input("Infisical HTTPS origin [https://us.infisical.com]: ").strip() or "https://us.infisical.com"
        settings = {
            "url": origin(base),
            "projectId": input("Project ID: ").strip(),
            "environment": input("Environment slug [dev]: ").strip() or "dev",
            "secretPath": input("Secret folder [/]: ").strip() or "/",
        }
        client = input("Machine identity client ID: ").strip()
        if not settings["projectId"] or not client or not settings["secretPath"].startswith("/"):
            raise SystemExit("Supply the project ID, client ID and an absolute secret folder.")
        identity = {
            "clientId": client,
            "clientSecret": enrollment.hidden("Machine identity client secret (hidden): "),
        }
        enrollment.publish(directory, [(credentials, json.dumps(identity)), (config, json.dumps(settings))])
    print("Provider configuration saved. Verify access with get-secret --exists SECRET_NAME.")


if __name__ == "__main__":
    enrollment.run(main)
