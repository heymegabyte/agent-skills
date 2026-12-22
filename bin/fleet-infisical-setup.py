#!/usr/bin/env python3
"""Enroll a machine identity interactively without contacting the provider."""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
import fleet_enrollment as enrollment
from fleet_infisical_origin import infisical_origin


def main():
    if len(sys.argv) != 1:
        raise SystemExit("Usage: fleet-infisical-setup")
    config = "infisical.json"
    credentials = "infisical-credentials.json"
    with enrollment.destination() as directory:
        enrollment.require_absent(directory, config, credentials)
        base = input("Infisical HTTPS origin [https://us.infisical.com]: ").strip() or "https://us.infisical.com"
        try:
            base = infisical_origin(base)
        except ValueError as error:
            raise SystemExit(str(error)) from None
        settings = {
            "url": base,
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
