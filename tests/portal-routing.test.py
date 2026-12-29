"""Exercise the actual router against a local index without service credentials."""
import importlib.util
import os
import re
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
QUERIES = {
    'swarmlink': 'Orca and Paperclip',
    'orca-coordination': 'Orca Multi-Agent',
    'cloudflare-portal': 'Cloudflare MCP portal',
    'composio-mcp': 'Composio MCP',
    'litellm-routing': 'LiteLLM gateway',
    'paperclip-coordination': 'Paperclip skill sync',
    'codex-portal': 'Codex Cloud skills',
    'claude-portal': 'Claude Code on the web',
    'google-portal': 'Antigravity Remote Agents',
}

class PortalTests(unittest.TestCase):
    def test_real_router(self):
        with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ, {
            "AGENT_SKILLS_ROOT": str(ROOT), "AGENT_SKILLS_STATE_ROOT": tmp,
            "AGENT_SKILLS_TELEMETRY_PATH": "", "EMDASH_ROUTER_BUDGET": "54000"
        }):
            spec = importlib.util.spec_from_file_location("router", ROOT / "bin/skill-router.py")
            router = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(router)
            for slug, prompt in QUERIES.items():
                with self.subTest(slug=slug):
                    result = router.cmd_route(prompt, tmp, offline=True)
                    selected = {row["id"]: row["reason"] for row in result["selected"]}
                    self.assertEqual(selected.get("skills/" + slug), "trigger-match")
            other = router.cmd_route("correct a typo in a footer", tmp, offline=True)
            self.assertFalse(any(row["id"] in {"skills/" + s for s in QUERIES} and
                                 row["reason"] == "trigger-match" for row in other["selected"]))

    def test_checks(self):
        for slug in QUERIES:
            if slug == "swarmlink":
                continue
            with self.subTest(slug=slug):
                data = (ROOT / 'skills' / slug / 'references/controls.md').read_text()
                rows = re.findall(r'^(\d+)\. \*\*(.+?)\*\*', data, re.MULTILINE)
                self.assertEqual([int(i) for i, _ in rows], list(range(1, 31)))
                self.assertEqual(len(set(title for _, title in rows)), 30)

if __name__ == "__main__":
    unittest.main()
