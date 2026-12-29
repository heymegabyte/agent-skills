import json
import os
import unittest
from unittest.mock import patch

from client_config import render, HEADER, OPERATOR, PRIMARY, ASSISTANT

class Profiles(unittest.TestCase):
    def test_identity(self):
        for client in ("codex", "claude", "antigravity", "gemini"):
            output = render(client)
            self.assertEqual(output.count(PRIMARY), 1)
            self.assertNotIn(OPERATOR, output)
            self.assertNotIn(ASSISTANT, output)
            self.assertIn(ASSISTANT, render(client, paperclip=True))

    def test_headers(self):
        with patch.dict(os.environ, {HEADER: "do-not-serialize"}):
            for client in ("claude", "codex"):
                output = render(client, operator=True)
                self.assertIn(HEADER, output)
                self.assertIn(OPERATOR, output)
                self.assertNotIn("do-not-serialize", output)
            for client in ("gemini", "antigravity", "web"):
                with self.assertRaises(ValueError):
                    render(client, operator=True)

    def test_shape(self):
        for client, field in (("claude","url"), ("gemini","httpUrl"), ("antigravity","serverUrl")):
            entry = json.loads(render(client))["mcpServers"]["megabyte-primary"]
            self.assertEqual(entry[field], PRIMARY)
            self.assertFalse(entry.get("trust"))
        self.assertIn('default_tools_approval_mode = "prompt"',render("codex"))
