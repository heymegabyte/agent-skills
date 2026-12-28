#!/usr/bin/env python3
"""Validate the scoped policy's wiring and distribution; not product conformance."""

from __future__ import annotations

import argparse
import fnmatch
import json
import re
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "bin/lib"))
from pack_contract import named_pack
from skill_metadata import decode_header, yaml

EXPECTED = {
    "builder": "Bolt.diy",
    "agentRuntime": "Cloudflare Agents",
    "agentUI": "AG-UI",
    "generativeUI": "json-render",
    "interactiveTools": "MCP Apps",
    "authentication": "Better Auth",
    "knowledge": "Cloudflare AI Search",
    "richContent": "PlateJS",
    "graphs": "React Flow",
    "video": "Remotion",
    "secrets": "Infisical",
    "credentialBroker": "Infisical Agent Vault",
    "sharedUtilitiesHome": "@theme.tools (heymegabyte/theme.tools)",
    "integrations": "Cloudflare-native OAuth2/PKCE & sync engine in @theme.tools (@theme.tools/integrations)",
    "automation": "Cloudflare-native workflow automation engine in @theme.tools (@theme.tools/workflows)",
    "socialPublishing": "Cloudflare-native social scheduling & distribution engine in @theme.tools (@theme.tools/social)",
}
LIBRARIES = {
    "coreWorkspace": {"catalog", "testing", "ui", "themes", "blog"},
    "absorbedSaasEngines": {
        "scheduling",
        "status",
        "integrations",
        "links",
        "crm",
        "billing",
        "workflows",
        "signing",
        "dataplane",
        "social",
        "keys",
        "forms",
        "inbox",
        "notifications",
        "kb",
    },
    "foundationalUtilities": {
        "flags",
        "media-video",
        "seo-geo",
        "i18n-a11y",
        "auth",
        "telemetry",
        "crawl-research",
        "agent-ui",
    },
}
MEMBERS = {
    "requiredGates": {
        "rollback",
        "approved-budget",
        "contract-tests",
        "real-journey-evidence",
        "tenant-isolation",
        "consumer-sync-acknowledgement",
        "license-review",
        "browser-visual-verification",
        "server-side-authorization",
        "supported-runtime",
        "vendor-delivery-evidence",
    },
    "statuses": {"specified", "verified", "deployed", "blocked", "not-started", "wired", "implemented"},
    "observability": {
        "Sentry",
        "Promptfoo",
        "Cloudflare",
        "PostHog",
        "Langfuse Cloud (2500ms fail-open)",
        "Google Tag Manager",
        "Google Analytics 4",
    },
}
PARAMETERS = {
    "catalog": {
        "components": "ui.theme.tools",
        "themes": "theme.tools",
        "sharedUtilities": "@theme.tools",
        "immutableVersions": True,
        "consumerForks": False,
    },
    "sync": {"mode": "reviewed-immutable-revision", "createsSchedule": False, "assumesHostUpdated": False},
    "supersedesInScope": {"builder": "VibeSDK", "knowledge": "QMD", "authenticationDefault": "Clerk"},
}
SCOPE = {
    "oneprompt.site",
    "theme.tools",
    "ui.theme.tools",
    "desktop.management",
    "inbox.vision",
    "pdf.kitchen",
    "status.charity",
}
RULE_OWNERS = {
    "rules/platform-shared-capabilities.md": ("platform", "2026-10-31"),
    "rules/theme-tools-canonical-components.md": ("design", "2026-10-31"),
    "rules/total-convergence-and-openspec-handoff.md": ("core", "2026-11-04"),
    "rules/platform-agent-ui.md": ("platform", "2026-10-31"),
    "rules/platform-knowledge-integrations.md": ("platform", "2026-10-31"),
    "rules/platform-content-media.md": ("platform", "2026-12-22"),
    "rules/parallel-multi-swarm-orchestration.md": ("platform", "2026-11-21"),
    "rules/oauth-client-provisioning.md": ("platform", "2026-12-23"),
    "rules/browser-desktop-runtime-corrections.md": ("platform", "2026-11-27"),
}
RULES = list(RULE_OWNERS)
PACKS = {pack: f"_packs/{pack}.yml" for pack, _ in RULE_OWNERS.values()}
ENTRYPOINTS = ("AGENTS.md", "control-plane/RUNTIME.md")


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError(f"duplicate JSON key: {key}")
        result[key] = value
    return result


def same_members(items, required):
    return (
        isinstance(items, list)
        and len(items) == len(required)
        and all(isinstance(item, str) for item in items)
        and set(items) == required
    )


def decisions(manifest: dict) -> list[str]:
    errors = []
    reviewed = manifest.get("reviewedAt")
    try:
        if not isinstance(reviewed, str) or date.fromisoformat(reviewed).isoformat() != reviewed:
            raise ValueError
    except ValueError:
        errors.append("Invalid policy review date")
    for field, required in MEMBERS.items():
        if not same_members(manifest.get(field), required):
            errors.append(f"Platform membership drift: {field}")
    for field, settings in PARAMETERS.items():
        actual = manifest.get(field)
        if not isinstance(actual, dict) or any(
            type(actual.get(key)) is not type(value) or actual[key] != value for key, value in settings.items()
        ):
            errors.append(f"Platform settings drift: {field}")
    libraries = manifest.get("defaultThemeToolsLibraries")
    if not isinstance(libraries, dict) or libraries.keys() != LIBRARIES.keys():
        errors.append("Invalid platform library tiers")
    else:
        for tier, names in LIBRARIES.items():
            if not same_members(libraries[tier], {"@theme.tools/" + name for name in names}):
                errors.append(f"Platform library drift: {tier}")
    choices = manifest.get("choices")
    for key, value in EXPECTED.items():
        if not isinstance(choices, dict) or choices.get(key) != value:
            errors.append(f"Mandatory choice drift: {key}")
    return errors


def remotion_review(receipt: dict) -> list[str]:
    """Compare local metadata with the reviewed Git tuple. Never fetch during validation."""
    errors = []
    expected = {
        "repository": "remotion-dev/skills",
        "routerPath": "skills/remotion-best-practices/SKILL.md",
        "localRule": "rules/platform-content-media.md",
        "reviewedAt": "2026-12-22",
        "routerVersion": "4.0.551",
        "commit": "2d814248b8204fd4ee081ec67a8d334f020a3b88",
        "routerBlob": "b25178cd42d83443721c247c84376b79014bbcd9",
    }
    if type(receipt.get("schemaVersion")) is not int or receipt["schemaVersion"] != 1:
        errors.append("Unsupported Remotion receipt schemaVersion")
    for key, approved in expected.items():
        value = receipt.get(key)
        if key in ("commit", "routerBlob") and not (isinstance(value, str) and re.fullmatch(r"[0-9a-f]{40}", value)):
            errors.append(f"Remotion {key} must be a full immutable SHA")
        elif value != approved:
            errors.append(f"Remotion {key} differs from the reviewed source")
    if receipt.get("vendored") is not False or receipt.get("integrationMode") != "reference-and-original-synthesis":
        errors.append("Upstream reuse mode requires explicit review")
    license_review = receipt.get("licenseReview")
    if not isinstance(license_review, str) or not license_review.strip():
        errors.append("Missing Remotion license review")
    if not same_members(
        receipt.get("guidance"),
        {
            "preserve-user-edits",
            "preview-before-export",
            "load-relevant-router-references",
            "typed-compositions",
            "frame-derived-timing",
            "captions-and-saas-runtime-review",
        },
    ):
        errors.append("Remotion guidance drift")
    refresh = receipt.get("refresh")
    expected_refresh = {
        "trigger": "relevant-remotion-loop-work",
        "steps": [
            "Resolve current upstream revision",
            "Review diff and applicable licensing",
            "Reconcile local requirements and tests",
            "Update this receipt only after review",
        ],
        "autoVendor": False,
    }
    # JSON zero compares equal to False in Python. Require an actual boolean.
    if not isinstance(refresh, dict) or refresh.get("autoVendor") is not False or refresh != expected_refresh:
        errors.append("Remotion refresh requires manual review without automatic vendoring")
    return errors


def validate(root: Path) -> list[str]:
    errors: list[str] = []

    def read(path: str) -> str:
        try:
            target = (root / path).resolve()
            if not target.is_relative_to(root.resolve()):
                errors.append(f"Path escapes repository: {path}")
                return ""
            return target.read_text(encoding="utf-8")
        except (OSError, ValueError, RuntimeError) as exc:
            errors.append(f"{path}: {exc}")
            return ""

    def data(path: str) -> dict:
        try:
            result = json.loads(read(path), object_pairs_hook=unique_object)
            if not isinstance(result, dict):
                raise ValueError("expected object")
            return result
        except (ValueError, TypeError) as exc:
            errors.append(f"{path}: invalid JSON object ({exc})")
            return {}

    manifest = data("reference/platform-stack.json")
    if type(manifest.get("schemaVersion")) is not int or manifest["schemaVersion"] != 2:
        errors.append("Unsupported policy schemaVersion")
    if not same_members(manifest.get("scope"), SCOPE):
        errors.append("Product scope drift")
    if manifest.get("migrationSources") != ["projectsites.dev"]:
        errors.append("Migration source drift")
    if manifest.get("pack") != PACKS["platform"]:
        errors.append("Platform pack path drift")
    if manifest.get("rules") != RULES:
        errors.append("Required policy modules drift")
    errors.extend(decisions(manifest))
    if manifest.get("upstream") != "reference/remotion-upstream.json":
        errors.append("Remotion upstream path drift")
    memberships: dict[str, list[str]] = {}
    for pack, path in PACKS.items():
        try:
            memberships[pack] = named_pack(root / "_packs", pack)
        except (OSError, ValueError) as exc:
            errors.append(f"{path}: invalid pack declaration ({exc})")
            memberships[pack] = []
    for path, (pack, review_date) in RULE_OWNERS.items():
        lines = read(path).splitlines()
        try:
            if not lines or lines[0] != "---":
                raise ValueError("missing opening delimiter")
            fields = decode_header(path, lines[1 : lines.index("---", 1)])
        except (yaml.YAMLError, ValueError, OverflowError, RecursionError):
            errors.append(f"{path}: invalid rule frontmatter")
            fields = {}
        if fields.get("pack") != pack:
            errors.append(f"{path}: wrong or missing pack")
        member_count = memberships[pack].count(path[:-3])
        if member_count == 0:
            errors.append(f"{path}: absent from {pack} pack")
        reviewed = fields.get("last_reviewed")
        if type(reviewed) is date:
            reviewed = reviewed.isoformat()
        if reviewed != review_date:
            errors.append(f"{path}: expected last_reviewed {review_date}")
    for member in memberships["platform"]:
        if member + ".md" not in RULE_OWNERS or RULE_OWNERS[member + ".md"][0] != "platform":
            errors.append(f"{member}: unexpected platform pack member")
    referenced = ["reference/platform-stack.json"]
    for key in ("prompt", "research", "upstream"):
        path = manifest.get(key)
        if not isinstance(path, str) or not path:
            errors.append(f"Missing {key} path")
        else:
            referenced.append(path)
            read(path)
    distribution = manifest.get("distributionFiles", [])
    if not isinstance(distribution, list) or not all(isinstance(path, str) for path in distribution):
        errors.append("Invalid distributionFiles")
        distribution = []
    if len(set(distribution)) != len(distribution):
        errors.append("Duplicate distributionFiles")
    for path in referenced:
        if path not in distribution:
            errors.append(f"Policy distributionFiles omits {path}")
    for path in ENTRYPOINTS:
        if "rules/platform-shared-capabilities.md" not in read(path):
            errors.append(f"{path}: missing scoped policy entrypoint")
    errors.extend(remotion_review(data("reference/remotion-upstream.json")))
    package = data("package.json")
    include = package.get("files", [])
    if not isinstance(include, list) or not all(isinstance(pattern, str) for pattern in include):
        errors.append("Invalid package files")
        include = []
    needed = [
        *RULES,
        *PACKS.values(),
        *ENTRYPOINTS,
        "scripts/check-platform-policy.py",
        "bin/lib/skill_metadata.py",
        "bin/lib/pack_contract.py",
        *dict.fromkeys(referenced + distribution),
    ]
    for path in needed:
        if path not in PACKS.values():
            read(path)
        if not any(fnmatch.fnmatchcase(path, pattern) for pattern in include):
            errors.append(f"Distribution excludes {path}")
    scripts = package.get("scripts")
    if (
        not isinstance(scripts, dict)
        or scripts.get("check:platform-policy") != "python3 scripts/check-platform-policy.py"
    ):
        errors.append("Missing package check:platform-policy command")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    try:
        errors = validate(args.root)
    except (TypeError, AttributeError) as exc:
        errors = [f"Malformed policy field: {exc}"]
    if errors:
        for error in errors:
            print(error, file=sys.stderr)
        return 1
    print("Platform policy wiring and distribution checks passed; product/runtime conformance not evaluated.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
