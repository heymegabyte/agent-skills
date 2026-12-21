"""Verify Python OpenCode command routing without launching providers."""

import importlib.util
import json
import os
import socket
import subprocess
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

FLEET = Path(__file__).resolve().parents[1] / "openclaw-fleet"
SPEC = importlib.util.spec_from_file_location("openclaw_fleet_cli", FLEET / "cli.py")
CLI = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CLI)


class OpenCodeRouting(unittest.TestCase):
    def build(self, alias, env):
        result = CLI.build_command(alias, FLEET, FLEET.parents[1], None, env)
        self.assertEqual(result[0][0], str(FLEET.parents[1] / "bin/opencode-deepseek.sh"))
        return result

    def test_configured_gateway_preserves_named_tiers(self):
        aliases = {
            "deepseek-flash": "litellm/deepseek-flash",
            "deepseek-v4-pro": "litellm/deepseek-v4-pro",
            "deepseek": "litellm/deepseek-v4-pro",
            "opencode": "litellm/deepseek-v4-pro",
        }
        for alias, model in aliases.items():
            with self.subTest(alias=alias):
                env = {"LITELLM_API_KEY": "fixture-gateway", "DEEPSEEK_API_KEY": "fixture-direct"}
                command, uses_prompt_flag, run_env = self.build(alias, env)
                self.assertEqual(command[1:], ["run", "--format", "json", "-m", model])
                self.assertFalse(uses_prompt_flag)
                self.assertEqual(run_env, env)
                self.assertIsNot(run_env, env)

    def test_broker_gateway_key_is_passed_to_wrapper(self):
        env = {"DEEPSEEK_API_KEY": "fixture-direct"}
        with patch.object(CLI, "resolve_secret", return_value="fixture-broker") as resolve:
            command, _, run_env = self.build("deepseek-flash", env)
        resolve.assert_called_once_with("LITELLM_API_KEY", run_env)
        self.assertEqual(command[-1], "litellm/deepseek-flash")
        self.assertEqual(run_env["LITELLM_API_KEY"], "fixture-broker")
        self.assertEqual(run_env["DEEPSEEK_API_KEY"], "fixture-direct")
        self.assertNotIn("LITELLM_API_KEY", env)

    def test_no_gateway_key_preserves_direct_route_without_key_substitution(self):
        env = {"DEEPSEEK_API_KEY": "fixture-direct"}
        for alias in ("deepseek-flash", "deepseek-v4-pro", "deepseek", "opencode"):
            with self.subTest(alias=alias):
                with patch.object(CLI, "resolve_secret", return_value=""):
                    command, _, run_env = self.build(alias, env)
                self.assertEqual(command[-1], "deepseek/deepseek-chat")
                self.assertEqual(run_env, env)
                self.assertNotIn("LITELLM_API_KEY", run_env)

    def test_hybrid_model_keeps_existing_gateway_route(self):
        with patch.object(CLI, "resolve_secret") as resolve:
            command, _, _ = self.build("hybrid-coder", {})
        resolve.assert_not_called()
        self.assertEqual(command[-1], "litellm/hybrid-coder")


class RelayRouting(unittest.TestCase):
    def test_gateway_outcomes_without_provider_access(self):
        env = {key: os.environ[key] for key in ("HOME", "PATH", "VOLTA_HOME") if key in os.environ}
        node = subprocess.check_output(["node", "-p", "process.execPath"], env=env, text=True, timeout=5).strip()
        with tempfile.TemporaryDirectory(dir="/tmp") as directory:
            endpoint = Path(directory) / "relay.sock"
            preload = Path(directory) / "offline.mjs"
            preload.write_text("""
import assert from "node:assert/strict";
import net from "node:net";
import { PassThrough } from "node:stream";
import { syncBuiltinESMExports } from "node:module";

const outcomes = ["timeout", "error", "connect", "lateError"];
net.createConnection = ({ host, port }) => {
  assert.equal(host, "llm.megabyte.space");
  assert.equal(port, 443);
  const outcome = outcomes.shift();
  assert.ok(outcome);
  const stream = new PassThrough();
  stream.setTimeout = (_, callback) => {
    if (callback) stream.once("timeout", callback);
    return stream;
  };
  queueMicrotask(() => {
    if (outcome === "error") stream.destroy(new Error("private upstream details"));
    else if (outcome === "lateError") {
      stream.emit("connect");
      stream.once("data", () => stream.destroy(new Error("private stream details")));
    } else stream.emit(outcome);
  });
  return stream;
};
syncBuiltinESMExports();
""")
            command = [node, "--import", str(preload), str(FLEET / "provider-relay.mjs"), str(endpoint), "litellm"]
            with subprocess.Popen(command, env=env, stderr=subprocess.PIPE, text=True) as relay:
                try:
                    for _ in range(100):
                        if endpoint.is_socket() or relay.poll() is not None:
                            break
                        time.sleep(0.02)
                    self.assertTrue(endpoint.is_socket())
                    for status, late_error in [(504, False), (502, False), (200, False), (200, True)]:
                        with (
                            self.subTest(status=status, late_error=late_error),
                            socket.socket(socket.AF_UNIX) as client,
                        ):
                            client.settimeout(3)
                            client.connect(str(endpoint))
                            client.sendall(
                                b"CONNECT llm.megabyte.space:443 HTTP/1.1\r\nHost: llm.megabyte.space:443\r\n\r\n"
                            )
                            with client.makefile("rb") as response:
                                self.assertTrue(response.readline().startswith(f"HTTP/1.1 {status} ".encode()))
                                if status == 200:
                                    self.assertEqual(response.readline(), b"\r\n")
                                    client.sendall(b"hello")
                                    if late_error:
                                        self.assertIn(response.read(), (b"", b"hello"))
                                    else:
                                        self.assertEqual(response.read(5), b"hello")
                                else:
                                    self.assertNotIn(b"private upstream details", response.read())
                finally:
                    relay.terminate()
                    try:
                        _, diagnostics = relay.communicate(timeout=5)
                    except subprocess.TimeoutExpired:
                        relay.kill()
                        relay.communicate()
                        raise
            self.assertEqual(json.loads(diagnostics), {"connected": 2, "denied": 0, "failed": 3})
