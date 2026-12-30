"""Offline Cloudflare MCP portal planning. Never requests a token or sends a PUT."""
import argparse
from copy import deepcopy
import hashlib
import json
from pathlib import Path


def digest(obj):
    return hashlib.sha256(json.dumps(obj, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def index(rows, key):
    result = {r[key]: r for r in rows}
    if len(result) != len(rows) or any(not v for v in result):
        raise ValueError("Duplicate or empty identifier")
    return result


def effective(server, inventory, kind):
    names = set(inventory[kind])
    if len(names) != len(inventory[kind]) or not all(isinstance(n, str) and n for n in names):
        raise ValueError("Invalid capability names")
    overrides = index(server.get("updated_" + kind, []), "name")
    if not set(overrides) <= names or type(server["default_disabled"]) is not bool:
        raise ValueError("Stale override or unknown default")
    if any(type(o.get("enabled")) is not bool for o in overrides.values()):
        raise ValueError("Unresolved existing capability state")
    return {n for n in names if overrides.get(n, {}).get("enabled", not server["default_disabled"])}


def plan(snapshot, fresh, targets):
    if not snapshot.get("version") or digest(snapshot) != digest(fresh):
        raise ValueError("Portal changed. Re-export and review.")
    body = deepcopy(snapshot["body"])
    if set(body) != {"name", "description", "hostname", "code_mode", "secure_web_gateway", "servers"}:
        raise ValueError("Unexpected portal shape")
    servers = index(body["servers"], "server_id")
    inventory = index(snapshot["inventory"], "id")
    if servers.keys() != inventory.keys() or not targets or not set(targets) <= servers.keys():
        raise ValueError("Target missing or inventory incomplete")
    for key, srv in servers.items():
        if set(srv) - {"server_id", "on_behalf", "default_disabled", "updated_tools", "updated_prompts"}:
            raise ValueError("Unexpected mapping field")
        if type(srv.get("on_behalf")) is not bool:
            raise ValueError("Unspecified identity")
        if key not in targets:
            continue
        inv = inventory[key]
        if inv["status"] != "ready" or not inv["tools"] or inv["auth"] == "required":
            raise ValueError("Wait for server readiness")
        old = deepcopy(srv)
        srv["default_disabled"] = True
        for kind in ("tools", "prompts"):
            allow = effective(old, inv, kind)
            field = "updated_" + kind
            values = index(srv.get(field, []), "name")
            for name in sorted(allow):
                values.setdefault(name, {"name": name, "enabled": True})
            if values:
                srv[field] = list(values.values())
            if effective(srv, inv, kind) != allow:
                raise ValueError("Would change existing access")
    return body


def verify(before, candidate, after):
    if {k: v for k, v in candidate.items() if k != "servers"} != {
            k: v for k, v in after["body"].items() if k != "servers"}:
        raise ValueError("Portal options changed")
    inv = index(before["inventory"], "id")
    actual_inv = index(after["inventory"], "id")
    wanted = index(candidate["servers"], "server_id")
    active = index(after["body"]["servers"], "server_id")
    if not (inv.keys() == actual_inv.keys() == wanted.keys() == active.keys()):
        raise ValueError("Membership changed")
    for key, server in wanted.items():
        for field in ("on_behalf", "default_disabled"):
            if server[field] != active[key][field]:
                raise ValueError(f"Mapping mismatch: {key} {field}")
        for field in ("auth", "shared_callback", "status"):
            if inv[key][field] != actual_inv[key][field]:
                raise ValueError(f"Unexpected change: {key} {field}")
        for kind in ("tools", "prompts"):
            if set(inv[key][kind]) != set(actual_inv[key][kind]):
                raise ValueError(f"Catalog changed: {key}")
            if effective(server, inv[key], kind) != effective(active[key], actual_inv[key], kind):
                raise ValueError(f"Access changed: {key} {kind}")
            def custom(row):
                return {c["name"]: (c.get("alias"), c.get("description"))
                        for c in row.get("updated_" + kind, []) if c.get("alias") or c.get("description")}
            if custom(server) != custom(active[key]):
                raise ValueError(f"Override mismatch: {key}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path)
    parser.add_argument("fresh", type=Path)
    parser.add_argument("servers", nargs="+")
    parser.add_argument("--after", type=Path)
    args = parser.parse_args()
    initial = json.loads(args.snapshot.read_text())
    payload = plan(initial, json.loads(args.fresh.read_text()), args.servers)
    if args.after:
        verify(initial, payload, json.loads(args.after.read_text()))
        print("Verified portal readback")
    else:
        print(json.dumps(payload, separators=(",", ":")))
