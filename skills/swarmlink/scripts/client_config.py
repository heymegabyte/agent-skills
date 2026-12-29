"""Print an opt-in client fragment. Never read credentials or edit a live config."""
import argparse
import json

PRIMARY = "https://mcp.megabyte.space/mcp"
ASSISTANT = "https://swarml.ink/mcp/paperclip"
OPERATOR = "https://llm.megabyte.space/mcp/composio"
HEADER = "SWARMLINK_OPERATOR_HEADER"


def render(client, *, paperclip=False, operator=False):
    if client not in ("codex", "claude", "gemini", "antigravity"):
        raise ValueError("Use an eligible local client")
    targets = {"megabyte-primary": PRIMARY}
    if paperclip:
        targets["paperclip-assistant"] = ASSISTANT
    if operator:
        if client not in ("codex", "claude"):
            raise ValueError("This profile needs a verified private header binding")
        targets["litellm-composio"] = OPERATOR
    if client == "codex":
        lines = []
        for name, url in targets.items():
            lines.extend([f"[mcp_servers.{name}]", f'url = "{url}"',
                          'default_tools_approval_mode = "prompt"', 'required = false'])
            if url == OPERATOR:
                lines.append('env_http_headers = { "x-litellm-api-key" = "' + HEADER + '" }')
            lines.append("")
        return "\n".join(lines)
    servers = {}
    for name, url in targets.items():
        if client == "claude":
            entry = {"type": "http", "url": url}
            if url == OPERATOR:
                entry["headers"] = {"x-litellm-api-key": "${" + HEADER + "}"}
        elif client == "gemini":
            entry = {"httpUrl": url, "trust": False}
        else:
            entry = {"serverUrl": url}
        servers[name] = entry
    return json.dumps({"mcpServers": servers}, indent=2) + "\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("client", choices=["codex", "claude", "gemini", "antigravity"])
    parser.add_argument("--paperclip", action="store_true", help="Verified human assistant deployment")
    parser.add_argument("--operator", action="store_true", help="Qualified interactive Composio operator only")
    options = parser.parse_args()
    try:
        print(render(**vars(options)), end="")
    except ValueError as error:
        parser.error(str(error))
